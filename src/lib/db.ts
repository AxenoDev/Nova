import mysql from 'mysql2/promise';

declare global {
    var __mysqlPool: mysql.Pool | undefined;
}

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'nova',
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
});

if (!global.__mysqlPool) global.__mysqlPool = pool;

export async function getConnection() {
    return pool.getConnection();
}

export async function executeQuery(sql: string, values?: any[]) {
    const connection = await getConnection();
    try {
        const [results] = await connection.execute(sql, values || []);
        return results;
    } finally {
        connection.release();
    }
}

export default pool;
