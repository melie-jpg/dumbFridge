module.exports = {
    testEnvironment: "node",
    testMatch: ["<rootDir>/src/**/*.test.ts"],
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/src/$1",
    },
    transform: {
        "^.+\\.tsx?$": ["ts-jest", { tsconfig: { module: "CommonJS" } }],
    },
};
