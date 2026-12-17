import { IDiscountDataSource } from "../ds-interfaces/IDiscountDataSource";
import Discount from "../../../data/model/Discount";
import ProductOfDiscount from "../../../data/model/ProductOfDiscount";

export default class DiscountDao implements IDiscountDataSource {

    private DiscountSequelize: any;
    private DiscountsProductsSequelize: any;
    private ProductSequelize: any;

    constructor(discountSequelize: any, discountsProductsSequelize: any, productSequelize: any) {
        this.DiscountSequelize = discountSequelize;
        this.DiscountsProductsSequelize = discountsProductsSequelize;
        this.ProductSequelize = productSequelize;
    }

    async getAllDiscounts(): Promise<Discount[]> {
        try {
            const discountsDb = await this.DiscountSequelize.findAll();
            if (discountsDb) {
                return Promise.all(discountsDb.map(async (discountDb: any) => new Discount(
                    discountDb.discountPercent,
                    discountDb.isGeneral,
                    discountDb.id,
                    await this.getProductsOfDiscount(discountDb.id)
                )));
            } else {
                throw new Error("Error al recuperar los descuentos");
            }
        } catch (error) {
            throw error;
        }
    }

    async getDiscountsOfProduct(productCode: string): Promise<Discount[]> {
        const discountsOfProduct: Discount[] = [];
        try {
            const discountsList = await this.DiscountsProductsSequelize.findAll({
                where: {
                    productCode: productCode
                }
            });
            for (const discountRow of discountsList) {
                const discountDb = await this.DiscountSequelize.findByPk(discountRow.discountId);
                discountsOfProduct.push(new Discount(
                    discountDb.discountPercent,
                    discountDb.isGeneral,
                    discountDb.id
                ));
            }
        } catch (error) {
            throw error;
        }
        return discountsOfProduct;
    }

    async getDiscountById(discountId: number): Promise<Discount> {
        try {
            const discountDb = await this.DiscountSequelize.findByPk(discountId);
            if (discountDb) {
                const products = await this.getProductsOfDiscount(discountId);
                return new Discount(
                    discountDb.discountPercent,
                    discountDb.isGeneral,
                    discountDb.id,
                    products
                );
            } else {
                throw new Error("Error al recuperar el descuento");
            }
        } catch (error) {
            throw error;
        }
    }

    async saveDiscount(discount: Discount): Promise<void> {
        try {
            const discountDb = await this.DiscountSequelize.create({
                discountPercent: discount.discountPercent,
                isGeneral: discount.isGeneral
            });
            if (discount.products) {
                for (const product of discount.products) {
                    await this.DiscountsProductsSequelize.create({
                        discountId: discountDb.id,
                        productCode: product.code
                    });
                }
            }
            return;
        } catch (error) {
            throw error;
        }
    }

    async updateDiscount(discount: Discount): Promise<void> {
        try {
            const discountDb = await this.DiscountSequelize.findByPk(discount.id);
            if (!discountDb) throw new Error("Descuento no encontrado");
            discountDb.discountPercent = discount.discountPercent;
            discountDb.isGeneral = discount.isGeneral;
            await discountDb.save();
            if (discount.products) {
                await this.DiscountsProductsSequelize.destroy({
                    where: {
                        discountId: discountDb.id
                    }
                });
                for (const product of discount.products) {
                    await this.DiscountsProductsSequelize.create({
                        discountId: discountDb.id,
                        productCode: product.code
                    });
                }
            }
            return;
        } catch (error) {
            throw error;
        }
    }

    async deleteDiscount(discountId: number): Promise<void> {
        try {
            const discountDb = await this.DiscountSequelize.findByPk(discountId);
            if (!discountDb) throw new Error("Descuento no encontrado");
            await discountDb.destroy();
            await this.DiscountsProductsSequelize.destroy({
                where: {
                    discountId: discountId
                }
            });
            return;
        } catch (error) {
            throw error;
        }
    }

    private async getProductsOfDiscount(discountId: number): Promise<ProductOfDiscount[]> {
        try {
            const productsCodes = await this.DiscountsProductsSequelize.findAll({
                where: {
                    discountId: discountId
                }
            });
            if (!productsCodes) throw new Error("Error al recuperar productos");
            return Promise.all(productsCodes.map(async (productCode: any) => {
                const product = await this.ProductSequelize.findByPk(productCode.productCode);
                return new ProductOfDiscount(product.code, product.name);
            }));
        } catch (error) {
            throw error;
        }
    }

}