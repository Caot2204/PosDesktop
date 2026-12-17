import { Sequelize, DataTypes } from 'sequelize';
import sqlite3 from 'sqlite3';
import DiscountDao from '../../src/data/datasource/ds-sequelize/DiscountDao';
import Discount from '../../src/data/model/Discount';
import ProductOfDiscount from '../../src/data/model/ProductOfDiscount';

describe('DiscountDao integration', () => {
  let sequelize: Sequelize;
  let DiscountModel: any;
  let ProductModel: any;
  let DiscountsProductsModel: any;
  let dao: DiscountDao;

  beforeAll(async () => {
    sequelize = new Sequelize({
      dialect: 'sqlite',
      dialectModule: sqlite3,
      storage: ':memory:',
      logging: false,
    });

    DiscountModel = sequelize.define('discounts', {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      discountPercent: {
        type: DataTypes.DOUBLE,
        allowNull: false,
      },
      isGeneral: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    }, { timestamps: false });

    ProductModel = sequelize.define('products', {
      code: {
        type: DataTypes.TEXT,
        primaryKey: true,
      },
      name: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
    }, { timestamps: false });

    DiscountsProductsModel = sequelize.define('discounts_products', {
      discountId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
      },
      productCode: {
        type: DataTypes.TEXT,
        primaryKey: true,
        allowNull: false,
      },
    }, { timestamps: false });

    await sequelize.sync({ force: true });
    await ProductModel.create({ code: 'P001', name: 'Coca Cola' });
    await ProductModel.create({ code: 'P002', name: 'Pan' });
    await ProductModel.create({ code: 'P003', name: 'Leche' });
    await ProductModel.create({ code: 'P004', name: 'Queso' });
    await ProductModel.create({ code: 'P005', name: 'Arroz' });
    dao = new DiscountDao(DiscountModel, DiscountsProductsModel, ProductModel);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  test('saveDiscount and getAllDiscounts', async () => {
    await dao.saveDiscount(new Discount(10, true));
    await dao.saveDiscount(new Discount(25, false));

    const all = await dao.getAllDiscounts();
    expect(all.length).toBeGreaterThanOrEqual(2);
    expect(all.some(d => d.discountPercent === 10 && d.isGeneral === true)).toBe(true);
    expect(all.some(d => d.discountPercent === 25 && d.isGeneral === false)).toBe(true);
  });

  test('getDiscountById returns saved discount', async () => {
    await dao.saveDiscount(new Discount(15, true));
    const all = await dao.getAllDiscounts();
    const saved = all.find(d => d.discountPercent === 15);

    const fetched = await dao.getDiscountById(saved!.id as number);
    expect(fetched.id).toBe(saved!.id);
    expect(fetched.discountPercent).toBe(15);
    expect(fetched.isGeneral).toBe(true);
  });

  test('updateDiscount updates percent and isGeneral', async () => {
    await dao.saveDiscount(new Discount(5, false));
    const all = await dao.getAllDiscounts();
    const saved = all.find(d => d.discountPercent === 5);

    await dao.updateDiscount(new Discount(30, true, saved!.id));

    const fetched = await dao.getDiscountById(saved!.id as number);
    expect(fetched.discountPercent).toBe(30);
    expect(fetched.isGeneral).toBe(true);
  });

  test('deleteDiscount removes discount', async () => {
    await dao.saveDiscount(new Discount(50, false));
    const all = await dao.getAllDiscounts();
    const toDelete = all.find(d => d.discountPercent === 50);

    await dao.deleteDiscount(toDelete!.id as number);

    await expect(dao.getDiscountById(toDelete!.id as number)).rejects.toThrow('Error al recuperar el descuento');
  });

  test('saveDiscount stores products and getDiscountById returns them', async () => {
    await dao.saveDiscount(new Discount(40, false, undefined, [
      new ProductOfDiscount('P001', ''),
      new ProductOfDiscount('P002', ''),
    ]));
    const all = await dao.getAllDiscounts();
    const saved = all.find(d => d.discountPercent === 40);

    const fetched = await dao.getDiscountById(saved!.id as number);
    expect(fetched.products).toHaveLength(2);
    expect(fetched.products!.map(p => p.code).sort()).toEqual(['P001', 'P002']);
    expect(fetched.products!.find(p => p.code === 'P001')!.productName).toBe('Coca Cola');
  });

  test('getAllDiscounts includes products of each discount', async () => {
    const all = await dao.getAllDiscounts();
    const withProducts = all.find(d => d.discountPercent === 40);

    expect(withProducts!.products).toHaveLength(2);
  });

  test('updateDiscount replaces products', async () => {
    await dao.saveDiscount(new Discount(45, false, undefined, [new ProductOfDiscount('P003', '')]));
    const all = await dao.getAllDiscounts();
    const saved = all.find(d => d.discountPercent === 45);

    await dao.updateDiscount(new Discount(45, false, saved!.id, [new ProductOfDiscount('P004', '')]));

    const fetched = await dao.getDiscountById(saved!.id as number);
    expect(fetched.products!.map(p => p.code)).toEqual(['P004']);
  });

  test('deleteDiscount removes its products relations', async () => {
    await dao.saveDiscount(new Discount(55, false, undefined, [new ProductOfDiscount('P005', '')]));
    const all = await dao.getAllDiscounts();
    const toDelete = all.find(d => d.discountPercent === 55);

    await dao.deleteDiscount(toDelete!.id as number);

    const relations = await DiscountsProductsModel.findAll({ where: { discountId: toDelete!.id } });
    expect(relations).toHaveLength(0);
  });

  test('same product can belong to multiple discounts', async () => {
    await dao.saveDiscount(new Discount(60, false, undefined, [new ProductOfDiscount('P001', '')]));
    await dao.saveDiscount(new Discount(65, false, undefined, [new ProductOfDiscount('P001', '')]));
    const all = await dao.getAllDiscounts();
    const first = all.find(d => d.discountPercent === 60);
    const second = all.find(d => d.discountPercent === 65);

    expect((await dao.getDiscountById(first!.id as number)).products!.map(p => p.code)).toEqual(['P001']);
    expect((await dao.getDiscountById(second!.id as number)).products!.map(p => p.code)).toEqual(['P001']);
  });

  test('getDiscountsOfProduct returns every discount containing the product', async () => {
    const discounts = await dao.getDiscountsOfProduct('P001');
    const percents = discounts.map(d => d.discountPercent).sort((a, b) => a - b);

    expect(percents).toEqual([40, 60, 65]);
  });

  test('getDiscountsOfProduct returns empty array when product has no discounts', async () => {
    expect(await dao.getDiscountsOfProduct('P999')).toEqual([]);
  });

  test('getDiscountById throws when discount not found', async () => {
    await expect(dao.getDiscountById(99999)).rejects.toThrow('Error al recuperar el descuento');
  });

  test('updateDiscount throws when discount not found', async () => {
    await expect(dao.updateDiscount(new Discount(20, false, 99999))).rejects.toThrow('Descuento no encontrado');
  });

  test('deleteDiscount throws when discount not found', async () => {
    await expect(dao.deleteDiscount(99999)).rejects.toThrow('Descuento no encontrado');
  });
});
