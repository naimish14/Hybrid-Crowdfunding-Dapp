import { useState } from "react";
import {
    Dialog, DialogTitle, DialogContent, IconButton,
    TextField, Button, Stack, Typography
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { createPool } from "../hooks/useEthers";
import type { Signer } from "ethers";



type Props = {
    open: boolean;
    onClose: () => void;
    signer?: Signer | null;

}


export default function CreatePoolDialog({ open, onClose, signer }: Props) {
    const [goalEth, setGoalEth] = useState("");
    const [days, setDays] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState<string | null>(null);


    const submit = async () => {
        setErr(null);

        const goalNum = Number(goalEth);
        const daysNum = Number(days);

        if (!goalEth || isNaN(goalNum) || goalNum <= 0) {
            setErr("Please enter a valid positive ETH goal.");
            return;
        }

        if (!days || isNaN(daysNum) || daysNum <= 0) {
            setErr("Please enter duration in days (> 0).");
            return;
        }

        const durationSec = Math.floor(daysNum * 86400);
        try {
            setBusy(true);
            await createPool(goalEth, durationSec);
            setGoalEth("");
            setDays("");
            onClose();
        } catch (e: any) {
            setErr(e?.reason || e?.message || "Transaction failed");
        } finally {
            setBusy(false);
        }


    }

    return (
           <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: "0 30px 60px rgba(15,23,42,0.18)",
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800 }}>
        Create New Pool
        <IconButton
          aria-label="close"
          onClick={onClose}
          disabled={busy}
          sx={{ position: "absolute", right: 16, top: 12 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 1, pb: 3 }}>
        <Stack spacing={2.5}>
          <div>
            <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
              Target Goal (ETH)
            </Typography>
            <TextField
              placeholder="e.g., 10"
              fullWidth size="medium"
              value={goalEth}
              onChange={(e) => setGoalEth(e.target.value)}
              disabled={busy}
              sx={{ mt: 0.8 }}
            />
          </div>

          <div>
            <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
              Duration (Days)
            </Typography>
            <TextField
              placeholder="e.g., 30"
              fullWidth size="medium"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              disabled={busy}
              sx={{ mt: 0.8 }}
            />
          </div>

          {err && (
            <Typography variant="body2" color="error">
              {err}
            </Typography>
          )}

          <Button
            onClick={submit}
            disabled={busy}
            sx={{
              mt: 1,
              py: 1.4,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              color: "white",
              backgroundImage: "linear-gradient(90deg, #667EEA 0%, #764BA2 100%)",
              "&:hover": {
                backgroundImage: "linear-gradient(90deg, #5A6DD8 0%, #6A4190 100%)",
              },
              boxShadow: "0 10px 30px rgba(102, 126, 234, 0.35)",
            }}
          >
            {busy ? "Creating..." : "Create Pool"}
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
























// import { useState } from "react";
// import {
//     Dialog, DialogTitle, DialogContent, IconButton,
//     TextField, Button, Stack, Typography, Select, MenuItem, FormControl
// } from "@mui/material";
// import CloseIcon from "@mui/icons-material/Close";
// import { createPool } from "../hooks/useEthers";
// import type { Signer } from "ethers";

// type Props = {
//     open: boolean;
//     onClose: () => void;
//     signer?: Signer | null;
// }

// export default function CreatePoolDialog({ open, onClose, signer }: Props) {
//     const [goalEth, setGoalEth] = useState("");
//     const [duration, setDuration] = useState("");
//     const [timeUnit, setTimeUnit] = useState<"minutes" | "days">("days");
//     const [busy, setBusy] = useState(false);
//     const [err, setErr] = useState<string | null>(null);

//     const submit = async () => {
//         setErr(null);

//         const goalNum = Number(goalEth);
//         const durationNum = Number(duration);

//         if (!goalEth || isNaN(goalNum) || goalNum <= 0) {
//             setErr("Please enter a valid positive ETH goal.");
//             return;
//         }

//         if (!duration || isNaN(durationNum) || durationNum <= 0) {
//             setErr(`Please enter duration in ${timeUnit} (> 0).`);
//             return;
//         }

//         // Convert to seconds based on time unit
//         const durationSec = timeUnit === "minutes" 
//             ? Math.floor(durationNum * 60)      // minutes to seconds
//             : Math.floor(durationNum * 86400);  // days to seconds

//         try {
//             setBusy(true);
//             await createPool(goalEth, durationSec);
//             setGoalEth("");
//             setDuration("");
//             onClose();
//         } catch (e: any) {
//             setErr(e?.reason || e?.message || "Transaction failed");
//         } finally {
//             setBusy(false);
//         }
//     }

//     return (
//         <Dialog
//             open={open}
//             onClose={busy ? undefined : onClose}
//             maxWidth="sm"
//             fullWidth
//             PaperProps={{
//                 sx: {
//                     borderRadius: 3,
//                     boxShadow: "0 30px 60px rgba(15,23,42,0.18)",
//                 },
//             }}
//         >
//             <DialogTitle sx={{ fontWeight: 800 }}>
//                 Create New Pool
//                 <IconButton
//                     aria-label="close"
//                     onClick={onClose}
//                     disabled={busy}
//                     sx={{ position: "absolute", right: 16, top: 12 }}
//                 >
//                     <CloseIcon />
//                 </IconButton>
//             </DialogTitle>

//             <DialogContent sx={{ pt: 1, pb: 3 }}>
//                 <Stack spacing={2.5}>
//                     <div>
//                         <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
//                             Target Goal (ETH)
//                         </Typography>
//                         <TextField
//                             placeholder="e.g., 10"
//                             fullWidth 
//                             size="medium"
//                             value={goalEth}
//                             onChange={(e) => setGoalEth(e.target.value)}
//                             disabled={busy}
//                             sx={{ mt: 0.8 }}
//                         />
//                     </div>

//                     <div>
//                         <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
//                             Duration
//                         </Typography>
//                         <Stack direction="row" spacing={1} sx={{ mt: 0.8 }}>
//                             <TextField
//                                 placeholder={timeUnit === "minutes" ? "e.g., 2" : "e.g., 30"}
//                                 fullWidth 
//                                 size="medium"
//                                 value={duration}
//                                 onChange={(e) => setDuration(e.target.value)}
//                                 disabled={busy}
//                             />
//                             <FormControl sx={{ minWidth: 120 }}>
//                                 <Select
//                                     value={timeUnit}
//                                     onChange={(e) => setTimeUnit(e.target.value as "minutes" | "days")}
//                                     disabled={busy}
//                                     size="medium"
//                                 >
//                                     <MenuItem value="minutes">Minutes</MenuItem>
//                                     <MenuItem value="days">Days</MenuItem>
//                                 </Select>
//                             </FormControl>
//                         </Stack>
//                         {timeUnit === "minutes" && (
//                             <Typography variant="caption" sx={{ color: "warning.main", mt: 0.5, display: "block" }}>
//                                 ⚠️ Testing mode: Pool expires in minutes
//                             </Typography>
//                         )}
//                     </div>

//                     {err && (
//                         <Typography variant="body2" color="error">
//                             {err}
//                         </Typography>
//                     )}

//                     <Button
//                         onClick={submit}
//                         disabled={busy}
//                         sx={{
//                             mt: 1,
//                             py: 1.4,
//                             borderRadius: 2,
//                             textTransform: "none",
//                             fontWeight: 700,
//                             color: "white",
//                             backgroundImage: "linear-gradient(90deg, #667EEA 0%, #764BA2 100%)",
//                             "&:hover": {
//                                 backgroundImage: "linear-gradient(90deg, #5A6DD8 0%, #6A4190 100%)",
//                             },
//                             boxShadow: "0 10px 30px rgba(102, 126, 234, 0.35)",
//                         }}
//                     >
//                         {busy ? "Creating..." : "Create Pool"}
//                     </Button>
//                 </Stack>
//             </DialogContent>
//         </Dialog>
//     );
// }