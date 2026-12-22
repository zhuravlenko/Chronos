const express = require('express');

const router = express.Router();
const authController = require('../controllers/authController.js');
const authMiddleware = require('../middlewares/auth.js');

router.get('/regions', authController.regions);

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/confirm-email/:confirmToken', authController.confirmEmail);
router.post('/confirm-email/resend', authController.resendConfirm);

router.post('/password-reset', authController.passwordReset);
router.post('/password-reset/:confirmToken', authController.passwordResConfirm);

router.get('/me', authMiddleware, authController.me);
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;
