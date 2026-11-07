const router=require('express').Router();const c=require('../controllers/authController');const {authenticate}=require('../middlewares/authMiddleware');
router.post('/login',c.loginRules,c.login);router.get('/me',authenticate,c.me);module.exports=router;
