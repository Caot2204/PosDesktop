import { Sequelize } from 'sequelize';
import sqlite3 from 'sqlite3';
import { runDatabaseMigrations } from '../../src/data/datasource/ds-sequelize/DatabaseMigrations';

describe('DatabaseMigrations integration', () => {
  let sequelize: Sequelize;

  beforeEach(async () => {
    sequelize = new Sequelize({
      dialect: 'sqlite',
      dialectModule: sqlite3,
      storage: ':memory:',
      logging: false,
    });

    // Esquema anterior: sales sin amountPayedWithCard y discounts_products con productCode como PK
    await sequelize.query(`CREATE TABLE sales (id TEXT PRIMARY KEY, total DOUBLE)`);
    await sequelize.query(`CREATE TABLE discounts_products (discountId INTEGER NOT NULL, productCode TEXT PRIMARY KEY NOT NULL)`);
    await sequelize.query(`INSERT INTO sales (id, total) VALUES ('S1', 100)`);
    await sequelize.query(`INSERT INTO discounts_products (discountId, productCode) VALUES (1, 'P001'), (2, 'P002')`);
  });

  afterEach(async () => {
    await sequelize.close();
  });

  test('adds amountPayedWithCard column and keeps existing sales', async () => {
    await runDatabaseMigrations(sequelize);

    const tableInfo = await sequelize.getQueryInterface().describeTable('sales');
    expect(tableInfo.amountPayedWithCard).toBeDefined();

    const [rows] = await sequelize.query(`SELECT id, total FROM sales`);
    expect(rows).toEqual([{ id: 'S1', total: 100 }]);
  });

  test('changes discounts_products primary key to composite and keeps data', async () => {
    await runDatabaseMigrations(sequelize);

    const tableInfo = await sequelize.getQueryInterface().describeTable('discounts_products');
    expect(tableInfo.discountId.primaryKey).toBe(true);
    expect(tableInfo.productCode.primaryKey).toBe(true);

    const [rows] = await sequelize.query(`SELECT discountId, productCode FROM discounts_products ORDER BY discountId`);
    expect(rows).toEqual([
      { discountId: 1, productCode: 'P001' },
      { discountId: 2, productCode: 'P002' },
    ]);
  });

  test('same product can be inserted in multiple discounts after migration', async () => {
    await runDatabaseMigrations(sequelize);

    await sequelize.query(`INSERT INTO discounts_products (discountId, productCode) VALUES (3, 'P001')`);

    const [rows] = await sequelize.query(`SELECT discountId FROM discounts_products WHERE productCode = 'P001' ORDER BY discountId`);
    expect(rows).toEqual([{ discountId: 1 }, { discountId: 3 }]);
  });

  test('running migrations twice does nothing', async () => {
    await runDatabaseMigrations(sequelize);
    await runDatabaseMigrations(sequelize);

    const [rows] = await sequelize.query(`SELECT name FROM SequelizeMeta ORDER BY name`);
    expect(rows).toEqual([
      { name: '001-sales-add-amount-payed-with-card' },
      { name: '002-discounts-products-composite-key' },
    ]);
  });
});
