const User = require('../models/User');
const ServiceRequest = require('../models/ServiceRequest');

/**
 * @desc    Update the authenticated administrator's profile details
 * @route   PUT /api/admin/profile
 * @access  Protected (Admin)
 */
const updateAdminProfile = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a name, email address, and phone number.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const existingUser = await User.findOne({
      email,
      _id: { $ne: req.user._id }
    });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, email, phone },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Administrator account not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Administrator profile updated successfully.',
      user
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }
    return next(error);
  }
};

/**
 * @desc    Get all registered users (Customers and Technicians)
 * @route   GET /api/admin/users
 * @access  Protected (Admin)
 */
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ role: { $in: ['customer', 'technician'] } })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all technicians for assignment dropdowns
 * @route   GET /api/admin/technicians
 * @access  Protected (Admin)
 */
const getTechnicians = async (req, res, next) => {
  try {
    const technicians = await User.find({ role: 'technician', accountStatus: 'active' })
      .select('name email phone city role')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: technicians.length,
      technicians
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all service requests across the system
 * @route   GET /api/admin/requests
 * @access  Protected (Admin)
 */
const getAllRequests = async (req, res, next) => {
  try {
    const requests = await ServiceRequest.find()
      .populate('customer', 'name email phone city')
      .populate('appliance', 'category brand modelNumber serialNumber')
      .populate('assignedTechnician', 'name email phone')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign an approved technician to a service request
 * @route   POST /api/admin/requests/:id/assign
 * @access  Protected (Admin)
 */
const assignTechnician = async (req, res, next) => {
  try {
    const { technicianId } = req.body;

    if (!technicianId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a technician ID for assignment.'
      });
    }

    const technician = await User.findById(technicianId);
    if (!technician || technician.role !== 'technician') {
      return res.status(404).json({
        success: false,
        message: 'Technician not found or invalid role.'
      });
    }

    if (technician.accountStatus !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign technician: Technician account is not active.'
      });
    }

    if (technician.technicianVerificationStatus !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign technician: Technician account is not approved.'
      });
    }

    const request = await ServiceRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Service request not found.'
      });
    }

    if (!['SUBMITTED', 'ASSIGNED', 'REJECTED'].includes(request.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot assign or reassign technician: Request is currently in '${request.status}' status. Only 'SUBMITTED', 'ASSIGNED', or 'REJECTED' requests can be assigned.`
      });
    }

    const prevStatus = request.status;
    const isReassignment = prevStatus === 'ASSIGNED' || prevStatus === 'REJECTED';
    request.assignedTechnician = technician._id;
    request.status = 'ASSIGNED';
    request.rejectionReason = '';
    request.statusHistory.push({
      fromStatus: prevStatus,
      toStatus: 'ASSIGNED',
      changedBy: req.user._id,
      technician: technician._id,
      changedAt: new Date(),
      note: `Administrator ${isReassignment ? 'reassigned' : 'assigned'} job to technician ${technician.name}.`
    });

    await request.save();

    res.status(200).json({
      success: true,
      message: `Technician ${technician.name} successfully ${isReassignment ? 'reassigned' : 'assigned'} to request ${request.requestNumber}.`,
      request
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateAdminProfile,
  getUsers,
  getTechnicians,
  getAllRequests,
  assignTechnician
};
