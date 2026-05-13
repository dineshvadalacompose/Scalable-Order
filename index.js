"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app_1 = __importDefault(require("./src/app"));
const logger_1 = __importDefault(require("./src/utils/logger"));
const PORT = process.env.PORT || 3000;
app_1.default.listen(PORT, () => {
    logger_1.default.info(`Server is running on port ${PORT}`);
});
