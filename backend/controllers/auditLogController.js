const model=require('../models/auditLogModel');const {ok,asyncHandler}=require('../utils/response');exports.list=asyncHandler(async(req,res)=>ok(res,await model.list()));
