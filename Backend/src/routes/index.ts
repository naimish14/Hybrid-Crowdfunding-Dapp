import Pool from "./pool";
import Investment from "./investment";
import User from "./user";
import Refund from "./refund";
import Auth from "./auth";
const routes=[
    ...Pool,
    ...Investment,
    ...User,
    ...Refund,
    ...Auth,
]
export default routes;