export default function WarrantyBadge({ warrantyDetails }) {
  if (!warrantyDetails || warrantyDetails.status === 'UNKNOWN') {
    return <span className="yellow-status">Warranty Unknown</span>;
  }
  if (warrantyDetails.status === 'ACTIVE') {
    return <span className="green-status">Active Warranty</span>;
  }
  return <span className="red-status">Expired Warranty</span>;
}
