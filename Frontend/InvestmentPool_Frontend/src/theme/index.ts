import { createTheme } from "@mui/material/styles";


export const theme = createTheme({
    typography: {
      fontFamily: [
        "Inter",
        "system-ui",
        "-apple-system",
        "Segoe UI",
        "Roboto",
        "Arial",
        "sans-serif",
      ].join(","),
      h6: { fontWeight: 700 },
    },
    shape: { borderRadius: 12 },
  });