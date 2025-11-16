import{createPool, getAllPools, getUserPools, closePool} from "../controller/pool";

const Pool=[
    {
        path: "/pool",
        method: "post",
        action: createPool,
      },
      
      {
        path: "/pool",
        method: "get",
        action: getAllPools,
      },
      {
        path: "/pool/:id",
        method: "get",
        action: getUserPools,
      },
      {
        path: "/pool/:id/close",
        method: "post",
        action: closePool,
      },
    
]

export default Pool;