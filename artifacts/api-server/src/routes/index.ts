import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ordersRouter from "./orders";
import schoolsRouter from "./schools";
import checkinRouter from "./checkin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(ordersRouter);
router.use(schoolsRouter);
router.use(checkinRouter);

export default router;
