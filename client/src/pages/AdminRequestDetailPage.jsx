import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { formatDateOnlyDisplay } from '../utils/dateUtils';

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
    switch (status) {
      case 'CLOSED':
        return <span className="green-status">Closed & Recorded</span>;
      case 'COMPLETED':
        return <span className="yellow-status">Completed (Awaiting Customer OTP)</span>;
      case 'IN_PROGRESS':
        return <span className="blue-status">In Repair</span>;
      case 'SUBMITTED':
        return <span className="red-status">Pending Assignment</span>;
      case 'REJECTED':
        return <span className="red-status">Rejected</span>;
      case 'CANCELLED':
        return <span className="red-status">Cancelled</span>;
      default:
        return <span className="blue-status">{status.replace(/_/g, ' ')}</span>;
    }
  };

  if (loading) {
    return (
      <main className="container" style={{ padding: '60px 0', textAlign: 'center' }}>
        <p>Loading job details...</p>
      </main>
    );
  }

  if (error || !request) {
    return (
      <main className="container" style={{ padding: '60px 0' }}>
        <div className="alert alert-error">{error || 'Service request not found.'}</div>
        <Link className="button" to="/admin/dashboard">
          Back to Admin Dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="container" style={{ padding: '40px 0' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <p className="small-heading">Administrator Job Details</p>
            <h1>Request {request.requestNumber}</h1>
          </div>
          <div>{getStatusBadge(request.status)}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', margin: '20px 0' }}>
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <p className="small-heading">Customer</p>
            <p><b>Name:</b> {customerInfo?.name || 'Customer'}</p>
            {customerInfo?.email && <p><b>Email:</b> {customerInfo.email}</p>}
            <p><b>Phone:</b> {request.contactPhone || customerInfo?.phone || 'Not provided'}</p>
            {customerInfo?.city && <p><b>City:</b> {customerInfo.city}</p>}
          </div>

          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <p className="small-heading">Appliance</p>
            <p><b>Category:</b> {request.appliance?.category}</p>
            <p><b>Brand:</b> {request.appliance?.brand || 'Unknown'}</p>
            <p><b>Model:</b> {request.appliance?.modelNumber || 'Not specified'}</p>
            {request.appliance?.serialNumber && <p><b>Serial:</b> {request.appliance.serialNumber}</p>}
            <p><b>Warranty:</b> {request.appliance?.warrantyDetails?.status || 'Unknown'}</p>
          </div>

          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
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

        <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '6px', marginBottom: '25px' }}>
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
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '20px', marginBottom: '25px' }}>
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

        <div style={{ borderTop: '1px solid #dbe2ea', paddingTop: '25px', marginTop: '20px' }}>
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

        <div className="actions" style={{ marginTop: '20px' }}>
          <Link className="outline-button" to="/admin/dashboard">
            Back to Admin Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
