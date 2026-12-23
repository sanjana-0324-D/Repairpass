import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { StatusBadge, StatCard, WorkspaceIcon, WorkspaceLayout } from '../components/WorkspaceLayout';
import { ADMIN_NAVIGATION } from '../components/adminNavigation';

const REQUEST_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' }
];

const ACTIVE_JOB_STATUSES = ['ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED', 'IN_PROGRESS'];
const ASSIGNABLE_STATUSES = ['SUBMITTED', 'ASSIGNED', 'REJECTED'];

const VIEW_TITLES = {
  overview: 'Overview',
  requests: 'Service Requests',
  technicians: 'Technician Management',
  customers: 'Customer Management',
  users: 'All Users',
  profile: 'System Administrator'
};

function statusLabel(status) {
  return (status || 'Unknown').replace(/_/g, ' ');
}

function RequestTable({ requests, technicians, assignmentMap, setAssignmentMap, assigningId, onAssign, searchText }) {
  const [editingAssignmentId, setEditingAssignmentId] = useState(null);
  const normalizedSearch = searchText.trim().toLowerCase();
  const visibleRequests = requests.filter((request) => {
    if (!normalizedSearch) return true;
    return [
      request.requestNumber,
      request.customer?.name,
      request.appliance?.brand,
      request.appliance?.category,
      request.problemDescription,
      request.assignedTechnician?.name
    ].some((value) => String(value || '').toLowerCase().includes(normalizedSearch));
  });

  if (!visibleRequests.length) {
    return <div className="workspace-empty"><strong>No matching service requests</strong><p>Try a different search or status filter.</p></div>;
  }

  return (
    <div className="workspace-table-wrap">
      <table className="workspace-table">
        <thead>
          <tr>
            <th>Request number</th>
            <th>Customer</th>
            <th>Appliance & issue</th>
            <th>Status</th>
            <th>Assigned technician</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {visibleRequests.map((request) => (
            <tr key={request._id}>
              <td>
                <strong className="workspace-request-number">{request.requestNumber}</strong>
                <small>{request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'Date unavailable'}</small>
              </td>
              <td>
                <strong>{request.customer?.name || 'Customer'}</strong>
                <small>{request.contactPhone || request.customer?.phone || 'No phone recorded'}</small>
              </td>
              <td className="workspace-issue-cell">
                <strong>{[request.appliance?.brand, request.appliance?.category].filter(Boolean).join(' ') || 'Appliance'}</strong>
                <small>{request.problemDescription || 'No issue description'}</small>
              </td>
              <td>
                <StatusBadge status={request.status}>{statusLabel(request.status)}</StatusBadge>
              </td>
              <td className="workspace-assignment-cell">
                {request.status === 'SUBMITTED' || request.status === 'REJECTED' || editingAssignmentId === request._id ? (
                  technicians.length ? (
                    <div className="workspace-assignment">
                      {request.status === 'REJECTED' && request.assignedTechnician?.name && (
                        <small className="workspace-current-technician">Previously assigned: {request.assignedTechnician.name}</small>
                      )}
                      <select
                        aria-label={`Technician for ${request.requestNumber}`}
                        value={assignmentMap[request._id] || ''}
                        onChange={(event) => setAssignmentMap((current) => ({ ...current, [request._id]: event.target.value }))}
                      >
                        <option value="">Select technician</option>
                        {technicians.map((technician) => (
                          <option key={technician._id} value={technician._id}>{technician.name}{technician.city ? ` · ${technician.city}` : ''}</option>
                        ))}
                      </select>
                      <div className="workspace-assignment-actions">
                        <button
                          type="button"
                          className="workspace-button workspace-button-small"
                          disabled={!assignmentMap[request._id] || assigningId === request._id}
                          onClick={() => {
                            onAssign(request._id);
                            setEditingAssignmentId(null);
                          }}
                        >
                          {assigningId === request._id ? 'Saving…' : request.status === 'SUBMITTED' ? 'Assign' : 'Reassign'}
                        </button>
                        {editingAssignmentId === request._id && (
                          <button
                            type="button"
                            className="workspace-assignment-cancel"
                            onClick={() => setEditingAssignmentId(null)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ) : <small>No active, approved technicians are available.</small>
                ) : request.status === 'ASSIGNED' ? (
                  <div className="workspace-assignment-view">
                    <strong className="workspace-tech-name">{request.assignedTechnician?.name || 'Not assigned'}</strong>
                    <button
                      type="button"
                      className="workspace-text-button"
                      onClick={() => setEditingAssignmentId(request._id)}
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <strong className="workspace-tech-name">{request.assignedTechnician?.name || 'Not assigned'}</strong>
                )}
              </td>
              <td>
                <Link className="workspace-link-button" to={`/admin/requests/${request._id}`}>View details</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserTable({ users, searchText }) {
  const normalizedSearch = searchText.trim().toLowerCase();
  const visibleUsers = users.filter((user) =>
    [user.name, user.email, user.phone, user.city, user.role]
      .some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
  );

  return visibleUsers.length ? (
    <div className="workspace-table-wrap">
      <table className="workspace-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Role</th><th>Account</th><th>Joined</th></tr></thead>
        <tbody>
          {visibleUsers.map((user) => (
            <tr key={user._id}>
              <td><strong>{user.name}</strong></td>
              <td>{user.email}</td>
              <td>{user.phone || '—'}</td>
              <td>{user.city || '—'}</td>
              <td><StatusBadge status={user.role}>{user.role}</StatusBadge></td>
              <td><StatusBadge status={user.accountStatus || 'active'}>{user.accountStatus || 'Active'}</StatusBadge></td>
              <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : <div className="workspace-empty"><strong>No matching users</strong><p>Try a different search.</p></div>;
}

export default function AdminDashboard() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedView = searchParams.get('view') || 'overview';
  const activeView = VIEW_TITLES[requestedView] ? requestedView : 'overview';
  const [users, setUsers] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [assignmentMap, setAssignmentMap] = useState({});
  const [assigningId, setAssigningId] = useState(null);
  const [requestFilter, setRequestFilter] = useState('all');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || ''
  });
  const [profileSaving, setProfileSaving] = useState(false);

  const handleProfileSave = async (event) => {
    event.preventDefault();
    const updatedProfile = {
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim()
    };

    if (!updatedProfile.name || !updatedProfile.email || !updatedProfile.phone) {
      setError('Name, email, and phone are required.');
      return;
    }

    try {
      setProfileSaving(true);
      setError('');
      setSuccess('');
      const response = await api.updateAdminProfile(updatedProfile);
      if (!response.success || !response.user) {
        setError(response.message || 'Profile update failed.');
        return;
      }
      updateUser(response.user);
      setSuccess(response.message || 'Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Profile update failed.');
    } finally {
      setProfileSaving(false);
    }
  };

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || ''
    });
  }, [user?.name, user?.email, user?.phone]);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setError('');
      const [usersRes, techsRes, requestsRes] = await Promise.all([
        api.getAdminUsers(),
        api.getAdminTechnicians(),
        api.getAdminRequests()
      ]);
      const allUsers = usersRes.users || [];
      const approvedTechIds = new Set(
        allUsers
          .filter((account) => account.role === 'technician' && account.technicianVerificationStatus === 'approved')
          .map((account) => account._id)
      );
      const assignableTechnicians = (techsRes.technicians || []).filter((technician) => approvedTechIds.has(technician._id));
      const allRequests = requestsRes.requests || [];

      setUsers(allUsers);
      setTechnicians(assignableTechnicians);
      setRequests(allRequests);
      setAssignmentMap(Object.fromEntries(
        allRequests
          .filter((request) => request.assignedTechnician && ASSIGNABLE_STATUSES.includes(request.status))
          .filter((request) => assignableTechnicians.some((technician) => technician._id === request.assignedTechnician._id))
          .map((request) => [request._id, request.assignedTechnician._id])
      ));
    } catch (err) {
      setError(err.message || 'Failed to load administrator data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleAssign = async (requestId) => {
    const request = requests.find((item) => item._id === requestId);
    if (!request || !ASSIGNABLE_STATUSES.includes(request.status)) {
      setError('This request can no longer be assigned or reassigned.');
      return;
    }
    const technicianId = assignmentMap[requestId];
    if (!technicianId) {
      setError('Select an approved active technician first.');
      return;
    }
    try {
      setAssigningId(requestId);
      setError('');
      setSuccess('');
      const response = await api.assignTechnician(requestId, technicianId);
      if (response.success) {
        setSuccess(response.message || 'Technician assigned successfully.');
        await loadAdminData();
      }
    } catch (err) {
      setError(err.message || 'Assignment failed.');
    } finally {
      setAssigningId(null);
    }
  };

  const counts = useMemo(() => {
    const customers = users.filter((account) => account.role === 'customer');
    const allTechnicians = users.filter((account) => account.role === 'technician');
    const activeRepairCount = requests.filter((request) => ACTIVE_JOB_STATUSES.includes(request.status)).length;
    const unassignedCount = requests.filter((request) => request.status === 'SUBMITTED').length;
    const actionRequests = requests.filter((request) => ['SUBMITTED', 'REJECTED'].includes(request.status));
    const activeTechCount = allTechnicians.filter((technician) => technician.accountStatus === 'active').length;
    return { customers, allTechnicians, activeRepairCount, unassignedCount, actionRequests, activeTechCount };
  }, [users, requests]);

  const filteredRequests = useMemo(() => requests.filter((request) => {
    switch (requestFilter) {
      case 'unassigned': return request.status === 'SUBMITTED';
      case 'assigned': return ['ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED'].includes(request.status);
      case 'in-progress': return request.status === 'IN_PROGRESS';
      case 'completed': return ['COMPLETED', 'CLOSED'].includes(request.status);
      case 'rejected': return request.status === 'REJECTED';
      case 'cancelled': return request.status === 'CANCELLED';
      default: return true;
    }
  }), [requests, requestFilter]);

  const filteredUsers = users.filter((account) => {
    if (activeView === 'users' && userRoleFilter !== 'all' && account.role !== userRoleFilter) return false;
    if (activeView === 'customers' && account.role !== 'customer') return false;
    if (activeView === 'technicians' && account.role !== 'technician') return false;
    if (activeView === 'technicians' && searchText.trim()) {
      const query = searchText.trim().toLowerCase();
      if (![account.name, account.email, account.phone, account.city].some((value) => String(value || '').toLowerCase().includes(query))) return false;
    }
    return true;
  });

  const setView = (view) => {
    setSearchParams(view === 'overview' ? {} : { view });
    setSearchText('');
    setError('');
    setSuccess('');
  };

  const title = VIEW_TITLES[activeView];
  const searchEnabled = ['requests', 'customers', 'users', 'technicians'].includes(activeView);

  return (
    <WorkspaceLayout
      title={title}
      subtitle={activeView === 'overview'
        ? 'A clear view of service operations across RepairPass.'
        : activeView === 'profile'
          ? 'Update your administrator account details.'
          : undefined}
      navigation={ADMIN_NAVIGATION}
      activeView={activeView}
      searchValue={searchText}
      onSearchChange={searchEnabled ? setSearchText : undefined}
      searchPlaceholder={activeView === 'requests' ? 'Search requests' : 'Search people'}
      queueCount={activeView === 'overview' && !loading ? counts.unassignedCount : undefined}
    >
      {(error || success) && (
        <div className={`workspace-alert ${error ? 'workspace-alert-error' : 'workspace-alert-success'}`} role="status">
          {error || success}
          <button type="button" aria-label="Dismiss message" onClick={() => { setError(''); setSuccess(''); }}>×</button>
        </div>
      )}

      {loading && <div className="workspace-loading">Loading admin workspace…</div>}

      {!loading && activeView === 'overview' && (
        <>
          <section className="workspace-stats" aria-label="Request summary">
            <StatCard label="Total Requests" value={requests.length} detail="All requests in the system" />
            <StatCard label="Unassigned Requests" value={counts.unassignedCount} detail="Waiting for a technician" tone={counts.unassignedCount ? 'warning' : 'default'} />
            <StatCard label="Active Repairs" value={counts.activeRepairCount} detail="Assigned and in progress" tone="blue" />
            <StatCard label="Eligible Technicians" value={technicians.length} detail="Active and approved for assignment" />
          </section>

          <section className="workspace-overview-grid">
            <article className="workspace-panel workspace-recent-panel">
              <div className="workspace-panel-heading">
                <div><h2>Recent Service Requests</h2><p>Latest requests submitted to the platform.</p></div>
                <button className="workspace-text-button" type="button" onClick={() => setView('requests')}>View all</button>
              </div>
              {requests.length ? (
                <div className="workspace-recent-list">
                  {requests.slice(0, 5).map((request) => (
                    <Link className="workspace-recent-row" to={`/admin/requests/${request._id}`} key={request._id}>
                      <span className="workspace-recent-mark"><WorkspaceIcon name="requests" /></span>
                      <span className="workspace-recent-copy">
                        <strong>{request.requestNumber}</strong>
                        <small>{request.customer?.name || 'Customer'} · {[request.appliance?.brand, request.appliance?.category].filter(Boolean).join(' ') || 'Appliance'}</small>
                      </span>
                      <StatusBadge status={request.status}>{statusLabel(request.status)}</StatusBadge>
                      <small className="workspace-recent-date">{request.createdAt ? new Date(request.createdAt).toLocaleDateString() : '—'}</small>
                    </Link>
                  ))}
                </div>
              ) : <div className="workspace-empty"><strong>No requests yet</strong><p>New service requests will appear here.</p></div>}
            </article>

            <article className="workspace-panel workspace-action-panel">
              <div className="workspace-panel-heading">
                <div><h2>Requests Requiring Action</h2><p>Unassigned or rejected requests need review.</p></div>
                <span className="workspace-count-pill">{counts.actionRequests.length}</span>
              </div>
              {counts.actionRequests.length ? (
                <div className="workspace-action-list">
                  {counts.actionRequests.slice(0, 5).map((request) => (
                    <Link className="workspace-action-row" to={`/admin/requests/${request._id}`} key={request._id}>
                      <span><strong>{request.requestNumber}</strong><small>{request.customer?.name || 'Customer'}</small></span>
                      <StatusBadge status={request.status}>{statusLabel(request.status)}</StatusBadge>
                    </Link>
                  ))}
                </div>
              ) : <div className="workspace-empty workspace-empty-compact"><strong>All caught up</strong><p>No requests currently require action.</p></div>}
              <button className="workspace-button workspace-button-wide" type="button" onClick={() => { setRequestFilter('unassigned'); setView('requests'); }}>
                Review requests
              </button>
            </article>
          </section>

          <section className="workspace-panel workspace-availability-panel">
            <div className="workspace-panel-heading">
              <div><h2>Technician Snapshot</h2><p>Current account status and active request workload.</p></div>
              <button className="workspace-text-button" type="button" onClick={() => setView('technicians')}>Manage technicians</button>
            </div>
            <div className="workspace-availability-summary">
              <div><strong>{counts.activeTechCount}</strong><span>Active technician accounts</span></div>
              <div><strong>{counts.allTechnicians.length - counts.activeTechCount}</strong><span>Suspended accounts</span></div>
              <div><strong>{technicians.length}</strong><span>Eligible for assignment</span></div>
            </div>
            {counts.allTechnicians.length > 0 && (
              <div className="workspace-tech-preview">
                {counts.allTechnicians.slice(0, 4).map((technician) => {
                  const activeJobs = requests.filter((request) =>
                    request.assignedTechnician?._id === technician._id && ACTIVE_JOB_STATUSES.includes(request.status)
                  ).length;
                  return (
                    <div className="workspace-tech-preview-row" key={technician._id}>
                      <span className="workspace-avatar workspace-avatar-small">{technician.name?.[0] || 'T'}</span>
                      <strong>{technician.name}</strong>
                      <small>{technician.city || '—'}</small>
                      <span>{activeJobs} active {activeJobs === 1 ? 'job' : 'jobs'}</span>
                      <StatusBadge status={technician.accountStatus || 'active'}>{technician.accountStatus || 'Active'}</StatusBadge>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {!loading && activeView === 'requests' && (
        <section className="workspace-panel">
          <div className="workspace-panel-heading workspace-requests-heading">
            <div><h2>Service Requests</h2><p>Inspect requests, review status history, and assign eligible technicians.</p></div>
            <button type="button" className="workspace-outline-button" onClick={loadAdminData} disabled={loading}>Refresh</button>
          </div>
          <div className="workspace-filter-row" role="group" aria-label="Filter requests by status">
            {REQUEST_FILTERS.map((filter) => {
              const count = filter.key === 'all' ? requests.length : filter.key === 'unassigned' ? counts.unassignedCount : filter.key === 'assigned'
                ? requests.filter((request) => ['ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'REACHED'].includes(request.status)).length
                : filter.key === 'in-progress' ? requests.filter((request) => request.status === 'IN_PROGRESS').length
                : filter.key === 'completed' ? requests.filter((request) => ['COMPLETED', 'CLOSED'].includes(request.status)).length
                : requests.filter((request) => request.status === filter.key.toUpperCase()).length;
              return (
                <button
                  type="button"
                  key={filter.key}
                  className={`workspace-filter${requestFilter === filter.key ? ' is-selected' : ''}`}
                  onClick={() => setRequestFilter(filter.key)}
                >
                  {filter.label}<span>{count}</span>
                </button>
              );
            })}
          </div>
          <RequestTable
            requests={filteredRequests}
            technicians={technicians}
            assignmentMap={assignmentMap}
            setAssignmentMap={setAssignmentMap}
            assigningId={assigningId}
            onAssign={handleAssign}
            searchText={searchText}
          />
        </section>
      )}

      {!loading && ['technicians', 'customers', 'users'].includes(activeView) && (
        <section className="workspace-panel">
          <div className="workspace-panel-heading">
            <div>
              <h2>{VIEW_TITLES[activeView]}</h2>
              <p>{activeView === 'technicians'
                ? 'Technician accounts and current workload.'
                : activeView === 'customers'
                ? 'Registered customer accounts.'
                : 'Customer and technician accounts registered on the platform.'}</p>
            </div>
            <button type="button" className="workspace-outline-button" onClick={loadAdminData} disabled={loading}>Refresh</button>
          </div>
          {activeView === 'users' && (
            <div className="workspace-filter-row workspace-role-filters" role="group" aria-label="Filter users by role">
              {[
                ['all', `All users (${users.length})`],
                ['customer', `Customers (${counts.customers.length})`],
                ['technician', `Technicians (${counts.allTechnicians.length})`]
              ].map(([role, label]) => (
                <button
                  type="button"
                  key={role}
                  className={`workspace-filter${userRoleFilter === role ? ' is-selected' : ''}`}
                  onClick={() => setUserRoleFilter(role)}
                >{label}</button>
              ))}
            </div>
          )}
          {activeView === 'technicians' ? (
            <div className="workspace-table-wrap">
              <table className="workspace-table">
                <thead><tr><th>Technician</th><th>Email</th><th>City</th><th>Active jobs</th><th>Account status</th></tr></thead>
                <tbody>
                  {filteredUsers.map((technician) => {
                    const activeJobs = requests.filter((request) =>
                      request.assignedTechnician?._id === technician._id && ACTIVE_JOB_STATUSES.includes(request.status)
                    ).length;
                    return (
                      <tr key={technician._id}>
                        <td><strong>{technician.name}</strong></td>
                        <td>{technician.email}</td>
                        <td>{technician.city || '—'}</td>
                        <td><strong>{activeJobs}</strong></td>
                        <td><StatusBadge status={technician.accountStatus || 'active'}>{technician.accountStatus || 'Active'}</StatusBadge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!filteredUsers.length && <div className="workspace-empty"><strong>No technicians found</strong></div>}
            </div>
          ) : (
            <>
              {activeView === 'customers' && <p className="workspace-result-count">{counts.customers.length} customer accounts</p>}
              <UserTable users={filteredUsers} searchText={searchText} />
            </>
          )}
        </section>
      )}

      {!loading && activeView === 'profile' && (
        <section className="workspace-panel workspace-profile-panel">
          <div className="workspace-panel-heading">
            <div><h2>System Administrator</h2><p>Manage your name and contact details.</p></div>
          </div>
          <form className="workspace-profile-form" onSubmit={handleProfileSave}>
            <div className="workspace-profile-form-grid">
              <label className="workspace-profile-field">
                Full name
                <input
                  type="text"
                  autoComplete="name"
                  required
                  value={profileForm.name}
                  onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
                />
              </label>
              <label className="workspace-profile-field">
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={profileForm.email}
                  onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
                />
              </label>
              <label className="workspace-profile-field">
                Phone number
                <input
                  type="tel"
                  autoComplete="tel"
                  required
                  value={profileForm.phone}
                  onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })}
                />
              </label>
              <div className="workspace-profile-role">
                <small>Role</small>
                <strong>System Administrator</strong>
              </div>
            </div>
            <div className="workspace-profile-form-actions">
              <button className="workspace-button" type="submit" disabled={profileSaving}>
                {profileSaving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                className="workspace-outline-button"
                type="button"
                disabled={profileSaving}
                onClick={() => setProfileForm({
                  name: user?.name || '',
                  email: user?.email || '',
                  phone: user?.phone || ''
                })}
              >
                Discard changes
              </button>
            </div>
          </form>
        </section>
      )}
    </WorkspaceLayout>
  );
}
