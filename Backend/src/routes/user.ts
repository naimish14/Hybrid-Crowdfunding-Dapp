import {registerUser, getUser, checkCanCreatePool} from "../controller/user";


const User = [
    {
        path: "/user",
        method: "post",
        action: registerUser,
    },
    {
        path: "/user/:id",
        method: "get",
        action: getUser,
    },
    {
        path: "/user/:id/check",
        method: "get",
        action: checkCanCreatePool,
    },
];

export default User;