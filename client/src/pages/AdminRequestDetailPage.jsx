import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { formatDateOnlyDisplay } from '../utils/dateUtils';
import { StatusBadge, WorkspaceLayout } from '../components/WorkspaceLayout';
import { ADMIN_NAVIGATION } from '../components/adminNavigation';

export default function AdminRequestDetailPage() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDetails() {
      try {
        setLoading(true);
        setError('');
        const [detailRes, listRes] = await Promise.all([
          api.getRequestById(id),
          api.getAdminRequests().catch(() => null)
        ]);

        if (detailRes.success && detailRes.request) {
          setRequest(detailRes.request);
          const matching = listRes?.requests?.find((item) => item._id === id);
          if (matching?.customer && typeof matching.customer === 'object') {
            setCustomerInfo(matching.customer);
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to load service request details.');
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [id]);

  const getStatusBadge = (status) => {
    const labels = {
      CLOSED: 'Closed & Recorded',
      COMPLETED: 'Completed (Awaiting Customer OTP)',
      IN_PROGRESS: 'In Repair',
      SUBMITTED: 'Pending Assignment'
    };
    return <StatusBadge status={status}>{labels[status] || (status || 'Unknown').replace(/_/g, ' ')}</StatusBadge>;
  };

  if (loading) {
    return (
      <WorkspaceLayout title="Request Details" subtitle="Loading service request information…" navigation={ADMIN_NAVIGATION} activeView="requests">
        <div className="workspace-loading">Loading request details…</div>
      </WorkspaceLayout>
    );
  }

  if (error || !request) {
    return (
      <WorkspaceLayout title="Request Details" navigation={ADMIN_NAVIGATION} activeView="requests">
        <div className="workspace-alert workspace-alert-error">{error || 'Service request not found.'}</div>
        <Link className="workspace-link-button" to="/admin/dashboard?view=requests">Back to service requests</Link>
      </WorkspaceLayout>
    );
  }

  return (
    <WorkspaceLayout
      title={`Request ${request.requestNumber}`}
      subtitle="Service request details and status history"
      navigation={ADMIN_NAVIGATION}
      activeView="requests"
    >
      <div className="workspace-panel workspace-request-detail">
        <div className="workspace-detail-heading">
          <div>
            <p className="small-heading">Administrator Job Details</p>
            <h2>Repair overview</h2>
          </div>
          <div>{getStatusBadge(request.status)}</div>
        </div>

        <div className="workspace-detail-grid">
          <div className="workspace-detail-card">
            <p className="small-heading">Customer</p>
            <p><b>Name:</b> {customerInfo?.name || 'Customer'}</p>
            {customerInfo?.email && <p><b>Email:</b> {customerInfo.email}</p>}
            <p><b>Phone:</b> {request.contactPhone || customerInfo?.phone || 'Not provided'}</p>
            {customerInfo?.city && <p><b>City:</b> {customerInfo.city}</p>}
          </div>

          <div className="workspace-detail-card">
            <p className="small-heading">Appliance</p>
            <p><b>Category:</b> {request.appliance?.category}</p>
            <p><b>Brand:</b> {request.appliance?.brand || 'Unknown'}</p>
            <p><b>Model:</b> {request.appliance?.modelNumber || 'Not specified'}</p>
            {request.appliance?.serialNumber && <p><b>Serial:</b> {request.appliance.serialNumber}</p>}
            <p><b>Warranty:</b> {request.appliance?.warrantyDetails?.status || 'Unknown'}</p>
          </div>

          <div className="workspace-detail-card">
            <p className="small-heading">Schedule & Assignment</p>
            <p><b>Preferred Date:</b> {formatDateOnlyDisplay(request.preferredDate)}</p>
            <p><b>Preferred Slot:</b> {request.preferredTimeSlot}</p>
            <p>
              <b>Assigned Technician:</b>{' '}
              {request.assignedTechnician?.name || <span style={{ color: '#64748b' }}>Pending Assignment</span>}
            </p>
            {request.assignedTechnician?.phone && <p><b>Technician Phone:</b> {request.assignedTechnician.phone}</p>}
            <p><b>Created:</b> {new Date(request.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="workspace-detail-issue">
          <p style={{ margin: 0 }}>
            <b>Reported Issue:</b> {request.problemDescription}
          </p>
        </div>

        {request.status === 'REJECTED' && (
          <div className="alert alert-error" style={{ marginBottom: '25px' }}>
            <strong>Rejected by Technician{request.assignedTechnician?.name ? ` (${request.assignedTechnician.name})` : ''}</strong>
            <div>
              Reason:{' '}
              {request.rejectionReason ||
                [...(request.statusHistory || [])].reverse().find((s) => s.toStatus === 'REJECTED')?.note ||
                'No reason recorded'}
            </div>
          </div>
        )}

        {request.completionDetails?.diagnosis && (
          <div className="workspace-detail-summary">
            <p className="small-heading">Repair & Billing Summary</p>
            <p><b>Diagnosis:</b> {request.completionDetails.diagnosis}</p>
            {request.completionDetails.repairNotes && (
              <p><b>Repair Notes:</b> {request.completionDetails.repairNotes}</p>
            )}
            {request.completionDetails.partsUsed?.length > 0 && (
              <div style={{ margin: '10px 0' }}>
                <b>Parts Replaced:</b>
                <ul style={{ margin: '6px 0 0 16px', fontSize: '13px' }}>
                  {request.completionDetails.partsUsed.map((part, idx) => (
                    <li key={idx}>
                      {part.partName} — Qty: {part.quantity} (₹{part.unitCost} each)
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p style={{ margin: '10px 0 0 0', color: '#1e3a8a' }}>
              <b>Final Repair Cost:</b> ₹{request.completionDetails.finalRepairCost || 0}
            </p>
          </div>
        )}

        <div className="workspace-detail-history">
          <h3>Status History & Audit Trail</h3>
          {request.statusHistory && request.statusHistory.length > 0 ? (
            <ul className="timeline-list">
              {request.statusHistory.map((step, idx) => (
                <li
                  key={idx}
                  className={`timeline-item ${idx === request.statusHistory.length - 1 ? 'active-step' : ''}`}
                >
                  <div style={{ fontWeight: 'bold', fontSize: '15px' }}>
                    {step.toStatus.replace(/_/g, ' ')}
                  </div>
                  <div className="time">{new Date(step.changedAt).toLocaleString()}</div>
                  {step.note && <p style={{ margin: '4px 0', fontSize: '13px' }}>{step.note}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p>No status history recorded yet.</p>
          )}
        </div>

        <div className="workspace-detail-actions">
          <Link className="outline-button" to="/admin/dashboard?view=requests">
            Back to service requests
          </Link>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
