import Conversation from "../models/conversation.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"
import User from "../models/user.model.js"

export const getCurrentUser=async (req,res)=>{
try {
    let user=await User.findById(req.userId).select("-password")
    if(!user){
        return res.status(400).json({message:"user not found"})
    }

    return res.status(200).json(user)
} catch (error) {
    return res.status(500).json({message:`current user error ${error}`})
}
}

export const editProfile=async (req,res)=>{
    try {
        let {name}=req.body
        let image;
        if(req.file){
            image=await uploadOnCloudinary(req.file.path)
        }
        let user=await User.findByIdAndUpdate(req.userId,{
           name,
           image
        },{new:true})

        if(!user){
            return res.status(400).json({message:"user not found"})
        }

        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({message:`profile error ${error}`})
    }
}


export const getOtherUsers = async (req, res) => {
    try {
        let users = await User.find({
            _id: { $ne: req.userId }
        }).select("-password");

        let conversations = await Conversation.find({
            partcipants: req.userId
        });

        let usersWithUnreadCount = users.map(user => {
            let conversation = conversations.find(conv =>
                conv.partcipants.some(
                    participant =>
                        String(participant) === String(user._id)
                )
            );

            let unreadCount = conversation
                ? conversation.unreadCounts.get(String(req.userId)) || 0
                : 0;

            return {
                ...user.toObject(),
                unreadCount
            };
        });

        return res.status(200).json(usersWithUnreadCount);

    } catch (error) {
        return res.status(500).json({
            message: `get other users error ${error}`
        });
    }
};


export const search =async (req,res)=>{
    try {
        let {query}=req.query
        if(!query){
            return res.status(400).json({message:"query is required"})
        }
        let users=await User.find({
            $or:[
                {name:{$regex:query,$options:"i"}},
                {userName:{$regex:query,$options:"i"}},
            ]
        })
        return res.status(200).json(users)
    } catch (error) {
        return res.status(500).json({message:`search users error ${error}`})
    }
}
