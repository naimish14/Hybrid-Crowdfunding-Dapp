import{createRefund, getUserRefunds, getPoolRefunds} from "../controller/refund";

const Refund = [
    {
        path: "/refund",
        method: "post",
        action: createRefund,
    },
    {
        path: "/refund/user/:id",
        method: "get",
        action: getUserRefunds,
    },
    {
        path: "/refund/pool/:id",
        method: "get",
        action: getPoolRefunds,
    },
];

export default Refund;
