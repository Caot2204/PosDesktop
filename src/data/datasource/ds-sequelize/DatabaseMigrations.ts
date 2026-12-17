import { DataTypes, Sequelize, QueryInterface } from 'sequelize';
import { RunnableMigration, SequelizeStorage, Umzug } from 'umzug';

// Las migraciones se ejecutan en orden y cada una se registra en la tabla SequelizeMeta.
// Agregar nuevas migraciones SIEMPRE al final del arreglo con un nombre nuevo.
const migrations: RunnableMigration<QueryInterface>[] = [
    {
        name: '001-sales-add-amount-payed-with-card',
        up: async ({ context: queryInterface }) => {
            const tableInfo = await queryInterface.describeTable('sales');
            if (tableInfo.amountPayedWithCard) return;
            await queryInterface.addColumn('sales', 'amountPayedWithCard', {
                type: DataTypes.DOUBLE,
                allowNull: true,
                defaultValue: null
            });
        }
    },
    {
        name: '002-discounts-products-composite-key',
        up: async ({ context: queryInterface }) => {
            const tableInfo = await queryInterface.describeTable('discounts_products');
            if (tableInfo.discountId.primaryKey) return;
            await queryInterface.sequelize.transaction(async (transaction) => {
                await queryInterface.sequelize.query(`
                    CREATE TABLE discounts_products_new (
                        discountId INTEGER NOT NULL,
                        productCode TEXT NOT NULL,
                        PRIMARY KEY (discountId, productCode)
                    )`, { transaction });
                await queryInterface.sequelize.query(`
                    INSERT OR IGNORE INTO discounts_products_new (discountId, productCode)
                    SELECT discountId, productCode FROM discounts_products`, { transaction });
                await queryInterface.sequelize.query('DROP TABLE discounts_products', { transaction });
                await queryInterface.sequelize.query('ALTER TABLE discounts_products_new RENAME TO discounts_products', { transaction });
            });
        }
    }
];

export async function runDatabaseMigrations(sequelize: Sequelize): Promise<void> {
    const umzug = new Umzug({
        migrations,
        context: sequelize.getQueryInterface(),
        storage: new SequelizeStorage({ sequelize }),
        logger: console,
    });
    await umzug.up();
}
