const bcrypt=require('bcryptjs'); const jwt=require('jsonwebtoken'); const {body}=require('express-validator');
const model=require('../models/authModel'); const {ok,fail,asyncHandler}=require('../utils/response'); const validate=require('../middlewares/validateMiddleware');
exports.setupStatus=asyncHandler(async(req,res)=>ok(res,{needsAdmin:(await model.countUsers())===0}));
exports.setupAdminRules=[body('username').trim().isLength({min:4,max:50}),body('password').isLength({min:8}),body('nama_lengkap').trim().notEmpty()];
exports.createFirstAdmin=[validate,asyncHandler(async(req,res)=>{if(await model.countUsers()>0)return fail(res,403,'Admin awal sudah dibuat. Gunakan login.');const hash=await bcrypt.hash(req.body.password,12);await model.createFirstAdmin(req.body.username,hash,req.body.nama_lengkap);ok(res,null,'Admin pertama berhasil dibuat. Silakan login.');})];
exports.loginRules=[body('username').trim().notEmpty(),body('password').notEmpty()];
exports.login=[validate,asyncHandler(async(req,res)=>{const user=await model.findActiveByUsername(req.body.username);if(!user||!(await bcrypt.compare(req.body.password,user.password)))return fail(res,401,'Username atau password salah.');const payload={id_user:user.id_user,username:user.username,nama_lengkap:user.nama_lengkap,role:user.role};const token=jwt.sign(payload,process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'8h'});ok(res,{token,user:payload},'Login berhasil.');})];
exports.me=(req,res)=>ok(res,req.user);
