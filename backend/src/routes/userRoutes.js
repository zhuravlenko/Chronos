const express = require('express');

const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middlewares/auth');
const upload = require('../utils/upload');

// user only
router.get('/regions', userController.getAvailableRegions);
router.use(authMiddleware);
router.get('/me', userController.getOwnProfile);
router.get('/:user_id', userController.getPublicProfile);
router.patch('/me', userController.updateProfile);
router.patch('/me/avatar', authMiddleware, upload.single('avatar'), userController.uploadAvatar);

router.delete('/me/avatar', authMiddleware, userController.removeAvatar);
router.delete('/me', userController.deleteProfile);
router.get('/me/holidays', userController.getNationalHolidays);

// calendar adjacent
router.get('/me/calendars', userController.getUsersCalendars);

// event adjacent
router.get('/me/events', userController.getUsersEvents);

module.exports = router;
