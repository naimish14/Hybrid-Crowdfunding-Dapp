import{investInPool, getInvestments, investmentByUser} from "../controller/investment";
const investments = [
    {
        path: "/investment",
        method: "post",
        action: investInPool,
    },
    {
        path: "/investment/:id",
        method: "get",
        action: getInvestments,
    },
    {
        path: "/investment/user/:id",
        method: "get",
        action: investmentByUser,
    },
];


export default investments;
