import { useState, useEffect, useRef } from 'react'
import AppLayout from '../components/AppLayout'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

export default function EmployeeManagement() {
  const { role } = useAuthStore()
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editEmp, setEditEmp] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '', email: '', password: 'Welcome@123', phone: '', role: 'Employee',
    departmentId: '', designation: '', gender: '', salary: '', address: '', emergencyContact: ''
  })

  const fetchAll = () => {
    setLoading(true)
    Promise.all([api.get('/employees'), api.get('/departments')])
      .then(([eRes, dRes]) => { setEmployees(eRes.data); setDepartments(dRes.data) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchAll() }, [])

  const openCreate = () => {
    setEditEmp(null)
    setForm({ name: '', email: '', password: 'Welcome@123', phone: '', role: 'Employee', departmentId: '', designation: '', gender: '', salary: '', address: '', emergencyContact: '' })
    setShowModal(true)
  }

  const openEdit = (emp) => {
    setEditEmp(emp)
    setForm({ name: emp.name, email: emp.email, phone: emp.phone, role: emp.role, departmentId: emp.departmentId || '', designation: emp.designation, gender: emp.gender, salary: emp.salary, address: emp.address, emergencyContact: emp.emergencyContact })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editEmp) {
        await api.put(`/employees/${editEmp.id}`, { ...form, salary: parseFloat(form.salary) || 0, departmentId: form.departmentId || null })
      } else {
        await api.post('/employees', { ...form, salary: parseFloat(form.salary) || 0, departmentId: form.departmentId || null })
      }
      setShowModal(false)
      fetchAll()
    } catch (err) {
      alert(err.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  const handleDeactivate = async (id) => {
    if (!confirm('Deactivate this employee?')) return
    try { await api.delete(`/employees/${id}`); fetchAll() } catch (err) { alert('Failed') }
  }

  const statusBadge = (status) => {
    const colors = { Active: 'bg-emerald-500/15 text-emerald-400', Inactive: 'bg-red-500/15 text-red-400', OnLeave: 'bg-amber-500/15 text-amber-400' }
    return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colors[status] || colors.Active}`}>{status}</span>
  }

  const columns = [
    { key: 'employeeCode', label: 'Code' },
    { key: 'name', label: 'Name', render: (val, row) => (
      <div>
        <p className="text-white font-medium text-sm">{val}</p>
        <p className="text-white/30 text-xs">{row.email}</p>
      </div>
    )},
    { key: 'designation', label: 'Designation' },
    { key: 'departmentName', label: 'Department' },
    { key: 'salary', label: 'Salary', render: val => `₹${Number(val).toLocaleString()}` },
    { key: 'employmentStatus', label: 'Status', render: val => statusBadge(val), sortable: false },
    { key: 'joinDate', label: 'Join Date', render: val => val ? new Date(val).toLocaleDateString() : '—' },
    ...(role === 'Admin' || role === 'Manager' ? [{
      key: 'id', label: 'Actions', sortable: false,
      render: (val, row) => (
        <div className="flex gap-2">
          <button onClick={(e) => { e.stopPropagation(); openEdit(row) }}
            className="text-xs px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 transition-colors">Edit</button>
          {role === 'Admin' && row.employmentStatus === 'Active' && (
            <button onClick={(e) => { e.stopPropagation(); handleDeactivate(val) }}
              className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">Deactivate</button>
          )}
        </div>
      )
    }] : [])
  ]

  return (
    <AppLayout>
      <div className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">Employee Management</h1>
            <p className="text-white/40 text-sm mt-1">{employees.length} employees total</p>
          </div>
          {(role === 'Admin' || role === 'Manager') && (
            <button onClick={openCreate}
              className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-violet-500/20 flex items-center gap-2">
              ➕ Add Employee
            </button>
          )}
        </div>

        <DataTable
          columns={columns}
          data={employees}
          loading={loading}
          emptyIcon="👥"
          emptyText="No employees found"
        />

        {showModal && (
          <Modal title={editEmp ? 'Edit Employee' : 'Add New Employee'} onClose={() => setShowModal(false)} size="lg">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: 'name', label: 'Full Name', required: true, type: 'text' },
                  { key: 'email', label: 'Email', required: !editEmp, type: 'email' },
                  { key: 'phone', label: 'Phone', type: 'tel' },
                  { key: 'designation', label: 'Designation', type: 'text' },
                  { key: 'salary', label: 'Salary', type: 'number' },
                ].map(field => (
                  <div key={field.key}>
                    <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">{field.label}</label>
                    <input
                      type={field.type || 'text'}
                      required={field.required}
                      value={form[field.key]}
                      onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Department</label>
                  <select value={form.departmentId} onChange={e => setForm(f => ({ ...f, departmentId: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                    <option value="">None</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Role</label>
                  <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                    <option value="Employee">Employee</option>
                    <option value="Manager">Senior Manager</option>
                    <option value="Recruiter">HR Recruiter</option>
                    <option value="Admin">Management Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Gender</label>
                  <select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 transition-all">
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-white/50 text-xs font-semibold uppercase tracking-wider mb-1.5">Address</label>
                <input type="text" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-500 transition-all" />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 glass border border-white/15 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-white/8 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 gradient-bg text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-violet-500/20">
                  {saving ? 'Saving...' : editEmp ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </AppLayout>
  )
}