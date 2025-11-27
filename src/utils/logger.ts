import log4js from "log4js";

// Централизованная конфигурация логгера
log4js.configure({
    appenders: {
        console: { type: "console" },
    },
    categories: {
        default: { appenders: ["console"], level: "info" },
    },
});

export function getLogger(category: string): log4js.Logger {
    return log4js.getLogger(category);
}

export default log4js;
