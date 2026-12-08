import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { isPreferredDateExpired, formatDateOnlyDisplay } from '../utils/dateUtils';

const ACCEPTED_JOB_STATUSES = [
  'ACCEPTED',
  'ON_THE_WAY',
  'REACHED',
  'IN_PROGRESS',
  'COMPLETED',
  'CLOSED'
];

export default function TechnicianDashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('new_requests');

  // Action state
  const [updatingJobId, setUpdatingJobId] = useState(null);
  const [rejectingJobId, setRejectingJobId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const loadJobs = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.getTechnicianJobs();
      if (res.success) {
        setJobs(res.jobs || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load assigned jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleAccept = async (job) => {
    setActionSuccess('');
    setError('');

    if (isPreferredDateExpired(job.preferredDate)) {
      setError(
        `Cannot accept job ${job.requestNumber || ''}: Preferred repair date (${formatDateOnlyDisplay(job.preferredDate)}) has already passed.`
      );
      return;
    }

    try {
      setUpdatingJobId(job._id);
      const res = await api.acceptJob(job._id);
      if (res.success) {
        setRejectingJobId(null);
        setRejectReason('');
        setActionSuccess(
          `Job ${res.job?.requestNumber || job.requestNumber || ''} accepted and moved to Accepted Jobs.`
        );
        await loadJobs();
      }
    } catch (err) {
      setError(err.message || 'Failed to accept job.');
    } finally {
      setUpdatingJobId(null);
    }
  };

  const handleRejectSubmit = async (e, job) => {
    e.preventDefault();
    setActionSuccess('');
    setError('');

    const trimmedReason = rejectReason.trim();
    if (!trimmedReason) {
      setError('Please provide a reason for rejecting this job.');
      return;
    }

    try {
      setRejecting(true);
      const res = await api.rejectJob(job._id, trimmedReason);
      if (res.success) {
        setActionSuccess(`Job ${res.job?.requestNumber || job.requestNumber || ''} rejected.`);
        setRejectingJobId(null);
        setRejectReason('');
        await loadJobs();
      }
    } catch (err) {
      setError(err.message || 'Failed to reject job.');
    } finally {
      setRejecting(false);
    }
  };

  const handleStatusUpdate = async (jobId, newStatus, noteText) => {
    try {
      setUpdatingJobId(jobId);
      setActionSuccess('');
      setError('');
      const res = await api.updateJobStatus(jobId, newStatus, noteText);
      if (res.success) {
        setActionSuccess(`Job status updated to ${newStatus.replace(/_/g, ' ')}.`);
        await loadJobs();
      }
    } catch (err) {
      setError(err.message || 'Failed to update job status.');
    } finally {
      setUpdatingJobId(null);
    }
  };

  const newRequests = jobs.filter((j) => j.status === 'ASSIGNED');
  const acceptedJobs = jobs.filter((j) => ACCEPTED_JOB_STATUSES.includes(j.status));
  const activeAcceptedCount = acceptedJobs.filter((j) =>
    ['ACCEPTED', 'ON_THE_WAY', 'REACHED', 'IN_PROGRESS'].includes(j.status)
  ).length;
  const completedJobsCount = acceptedJobs.filter((j) =>
    ['COMPLETED', 'CLOSED'].includes(j.status)
  ).length;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CLOSED':
        return <span className="green-status">Closed / Verified</span>;
      case 'COMPLETED':
        return <span className="yellow-status">Completed (Customer OTP)</span>;
      case 'IN_PROGRESS':
        return <span className="blue-status">In Repair</span>;
      case 'ACCEPTED':
        return <span className="blue-status">Accepted</span>;
      case 'ASSIGNED':
        return <span className="yellow-status">New Request</span>;
      case 'REJECTED':
        return <span className="red-status">Rejected</span>;
      default:
        return <span className="blue-status">{status.replace(/_/g, ' ')}</span>;
    }
  };

  return (
    <main className="container" style={{ padding: '35px 0' }}>
      <div className="welcome">
        <div>
          <p className="small-heading">Technician Portal</p>
          <h1>Welcome, {user?.name}</h1>
          <p>Review incoming assignment requests, accept work to unlock customer contact details, and manage active repairs.</p>
        </div>
        <button className="outline-button" onClick={loadJobs} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh List'}
        </button>
      </div>

      {actionSuccess && <div className="alert alert-success">{actionSuccess}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Technician KPI Summary */}
      <section className="four-columns summary" style={{ marginBottom: '30px' }}>
        <div className="card">
          <p className="small-heading">New Requests</p>
          <strong>{loading ? '...' : newRequests.length}</strong>
          <p>Pending Accept / Reject</p>
        </div>
        <div className="card">
          <p className="small-heading">Accepted Jobs</p>
          <strong>{loading ? '...' : acceptedJobs.length}</strong>
          <p>{activeAcceptedCount} active in progress</p>
        </div>
        <div className="card">
          <p className="small-heading">Finished</p>
          <strong>{loading ? '...' : completedJobsCount}</strong>
          <p>Completed / Closed</p>
        </div>
        <div className="card">
          <p className="small-heading">Account Status</p>
          <strong style={{ fontSize: '20px', color: '#15803d', marginTop: '14px' }}>Active Technician</strong>
          <p>Authorized for field service</p>
        </div>
      </section>

      {/* Instagram-Inspired Two-Section Navigation Tabs */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '2px solid #e2e8f0', marginBottom: '25px' }}>
        <button
          type="button"
          className={activeTab === 'new_requests' ? 'button' : 'buttonout'}
          onClick={() => setActiveTab('new_requests')}
          style={{ borderRadius: '6px 6px 0 0' }}
        >
          New Requests ({newRequests.length})
        </button>
        <button
          type="button"
          className={activeTab === 'accepted_jobs' ? 'button' : 'buttonout'}
          onClick={() => setActiveTab('accepted_jobs')}
          style={{ borderRadius: '6px 6px 0 0' }}
        >
          Accepted Jobs ({acceptedJobs.length})
        </button>
      </div>

      {loading ? (
        <p style={{ marginTop: '20px' }}>Loading technician workspace...</p>
      ) : activeTab === 'new_requests' ? (
        /* SECTION 1: NEW REQUESTS (Message-Request Style) */
        <section className="section" style={{ paddingTop: '0' }}>
          <div style={{ marginBottom: '18px' }}>
            <p className="small-heading">Message Requests Queue</p>
            <h2>New Requests</h2>
            <p style={{ color: '#64748b' }}>
              Accept a request to move it to Accepted Jobs and reveal customer contact details, or reject with a reason.
            </p>
          </div>

          {newRequests.length > 0 ? (
            <div className="two-columns">
              {newRequests.map((job) => {
                const isExpiredAssignment = isPreferredDateExpired(job.preferredDate);

                return (
                  <div key={job._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {/* Prominent Top Action Bar */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                        paddingBottom: '12px',
                        borderBottom: '1px solid #e2e8f0'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '18px', color: '#1e3a8a' }}>{job.requestNumber}</strong>
                        <div style={{ marginTop: '4px' }}>
                          {isExpiredAssignment ? (
                            <span className="red-status" style={{ marginBottom: 0 }}>
                              Expired (Preferred Date Passed)
                            </span>
                          ) : (
                            <span className="yellow-status" style={{ marginBottom: 0 }}>
                              New Request
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                        {!isExpiredAssignment && (
                          <button
                            type="button"
                            className="button"
                            style={{ padding: '7px 14px', fontSize: '13px' }}
                            onClick={() => handleAccept(job)}
                            disabled={updatingJobId === job._id || rejecting}
                          >
                            {updatingJobId === job._id ? 'Accepting...' : 'Accept'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="buttonout"
                          style={{ padding: '7px 14px', fontSize: '13px', borderColor: '#b91c1c', color: '#b91c1c' }}
                          onClick={() => {
                            setError('');
                            setActionSuccess('');
                            setRejectingJobId(rejectingJobId === job._id ? null : job._id);
                            setRejectReason('');
                          }}
                          disabled={updatingJobId === job._id || rejecting}
                        >
                          {rejectingJobId === job._id ? 'Cancel' : 'Reject'}
                        </button>
                      </div>
                    </div>

                    {/* Mandatory Rejection Reason Form */}
                    {rejectingJobId === job._id && (
                      <form
                        onSubmit={(e) => handleRejectSubmit(e, job)}
                        style={{
                          background: '#fef2f2',
                          border: '1px solid #fecaca',
                          borderRadius: '6px',
                          padding: '12px'
                        }}
                      >
                        <label style={{ marginTop: 0 }}>Rejection Reason *</label>
                        <input
                          type="text"
                          placeholder="Enter rejection reason (required)"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          required
                        />
                        <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                          <button
                            type="submit"
                            className="button"
                            disabled={rejecting}
                            style={{
                              marginTop: 0,
                              width: 'auto',
                              padding: '6px 14px',
                              fontSize: '13px',
                              background: '#b91c1c',
                              borderColor: '#b91c1c'
                            }}
                          >
                            {rejecting ? 'Rejecting...' : 'Confirm Reject'}
                          </button>
                          <button
                            type="button"
                            className="outline-button"
                            onClick={() => {
                              setRejectingJobId(null);
                              setRejectReason('');
                            }}
                            style={{ marginTop: 0, width: 'auto', padding: '6px 14px', fontSize: '13px' }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Job & Appliance Info (Customer Identity Hidden Until Accepted) */}
                    <div>
                      <p style={{ marginBottom: '6px', color: '#1f2937' }}>
                        <strong>Appliance:</strong> {job.appliance?.brand} {job.appliance?.category}
                        {job.appliance?.modelNumber ? ` (${job.appliance.modelNumber})` : ''}
                      </p>
                      <p style={{ marginBottom: '6px', color: '#1f2937' }}>
                        <strong>Issue:</strong> {job.problemDescription}
                      </p>
                      <p style={{ marginBottom: '6px', color: '#1f2937' }}>
                        <strong>Preferred Schedule:</strong> {formatDateOnlyDisplay(job.preferredDate)} • {job.preferredTimeSlot}
                      </p>
                    </div>

                    <div className="alert alert-info" style={{ marginBottom: 0, fontSize: '13px' }}>
                      Customer name, phone number, and address are hidden until you accept this request.
                    </div>

                    <div>
                      <Link
                        className="outline-button"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        to={`/technician/jobs/${job._id}`}
                      >
                        View Job Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No new requests</h3>
              <p>You have no pending job assignments awaiting review. Check Accepted Jobs for active repairs.</p>
            </div>
          )}
        </section>
      ) : (
        /* SECTION 2: ACCEPTED JOBS (Full Customer Info & Status Actions) */
        <section className="section" style={{ paddingTop: '0' }}>
          <div style={{ marginBottom: '12px' }}>
            <p className="small-heading">Active & Completed Work Orders</p>
            <h2>Accepted Jobs</h2>
            <p style={{ color: '#64748b' }}>
              Customer contact details and on-site repair progression controls are available below.
            </p>
          </div>

          {acceptedJobs.length > 0 ? (
            <div className="table-box" style={{ marginTop: '20px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Ticket Code</th>
                    <th>Appliance</th>
                    <th>Customer & Address</th>
                    <th>Problem Description</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {acceptedJobs.map((job) => (
                    <tr key={job._id}>
                      <td>
                        <strong>{job.requestNumber}</strong>
                      </td>
                      <td>
                        {job.appliance?.brand} {job.appliance?.category}
                        {job.appliance?.modelNumber && (
                          <div style={{ fontSize: '12px', color: '#64748b' }}>Model: {job.appliance.modelNumber}</div>
                        )}
                      </td>
                      <td>
                        <strong>{job.customer?.name}</strong>
                        <div style={{ fontSize: '13px' }}>📞 {job.contactPhone || job.customer?.phone}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          📍 {job.customer?.city || 'Address not specified'}
                        </div>
                      </td>
                      <td style={{ maxWidth: '220px' }}>{job.problemDescription}</td>
                      <td>
                        {formatDateOnlyDisplay(job.preferredDate)}
                        <br />
                        <span style={{ fontSize: '12px', color: '#64748b' }}>{job.preferredTimeSlot}</span>
                      </td>
                      <td>{getStatusBadge(job.status)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {job.status === 'ACCEPTED' && (
                            <button
                              type="button"
                              className="button"
                              style={{ padding: '5px 10px', fontSize: '12px' }}
                              disabled={updatingJobId === job._id}
                              onClick={() =>
                                handleStatusUpdate(
                                  job._id,
                                  'ON_THE_WAY',
                                  'Technician is en route to customer location.'
                                )
                              }
                            >
                              On The Way
                            </button>
                          )}
                          {job.status === 'ON_THE_WAY' && (
                            <button
                              type="button"
                              className="button"
                              style={{ padding: '5px 10px', fontSize: '12px' }}
                              disabled={updatingJobId === job._id}
                              onClick={() =>
                                handleStatusUpdate(job._id, 'REACHED', 'Technician arrived at doorstep.')
                              }
                            >
                              Reached
                            </button>
                          )}
                          {(job.status === 'REACHED' || job.status === 'ACCEPTED') && (
                            <button
                              type="button"
                              className="button"
                              style={{ padding: '5px 10px', fontSize: '12px' }}
                              disabled={updatingJobId === job._id}
                              onClick={() =>
                                handleStatusUpdate(
                                  job._id,
                                  'IN_PROGRESS',
                                  'Physical diagnosis and repair work started.'
                                )
                              }
                            >
                              Start Repair
                            </button>
                          )}
                          <Link
                            className="outline-button"
                            style={{ padding: '5px 10px', fontSize: '12px' }}
                            to={`/technician/jobs/${job._id}`}
                          >
                            Manage Job
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No accepted jobs yet</h3>
              <p>Accept a request from the New Requests tab to view customer contact details and begin service.</p>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
