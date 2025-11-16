import "reflect-metadata";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { errorHandler } from "./middleware/error";
import { authenticateCognito } from "./middleware/auth";
import routes from "./routes";
import { AppDataSource } from "./data-source";
import { startChainListeners } from "./chain/listener"; 

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

const publicRoutes = [
  { method: 'get', path: '/pool' },           
  { method: 'post', path: '/users/register' }, 
  { method: 'get', path: '/health' },          
];

routes.forEach((route) => {
  const isPublic = publicRoutes.some(
    pr => pr.method === route.method && pr.path === route.path
  );
  
  const handlers = isPublic 
    ? [route.action] 
    : [authenticateCognito, route.action];
  
  (app as any)[route.method](route.path, ...handlers);
  
  const authStatus = isPublic ? '(public)' : '(protected)';
  console.log(`✅ ${route.method.toUpperCase().padEnd(6)} ${route.path} ${authStatus}`);
});

app.use(errorHandler);

AppDataSource.initialize()
  .then(async () => {
    console.log("✅ Connected to PostgreSQL");
    console.log(
      "Entities loaded:",
      AppDataSource.entityMetadatas.map((e) => e.name)
    );

    try {
      await startChainListeners(AppDataSource);
      console.log("✅ Blockchain listeners started");
    } catch (err) {
      console.error("❌ Failed to start chain listeners:", err);
    }

    app.listen(PORT, () => {
      console.log(`🚀 Backend running on http://localhost:${PORT}`);
      console.log(`📝 Total routes registered: ${routes.length}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to DB:", err);
    process.exit(1);
  });