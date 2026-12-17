import { IDiscountDataSource } from "../datasource/ds-interfaces/IDiscountDataSource";
import Discount from "../model/Discount";

export default class DiscountRepository {

    private discountDataSource: IDiscountDataSource;

    constructor(discountDataSource: IDiscountDataSource) {
        this.discountDataSource = discountDataSource;
    }

    async getAllDiscounts() {
        try {
            return this.discountDataSource.getAllDiscounts();
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async getDiscountsOfProduct(productCode: string) {
        try {
            return this.discountDataSource.getDiscountsOfProduct(productCode);
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async getDiscountById(discountId: number) {
        try {
            return this.discountDataSource.getDiscountById(discountId);
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async saveDiscount(discount: Discount) {
        try {
            await this.discountDataSource.saveDiscount(discount);
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async updateDiscount(discount: Discount) {
        try {
            await this.discountDataSource.updateDiscount(discount);
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async deleteDiscount(discountId: number) {
        try {
            await this.discountDataSource.deleteDiscount(discountId);
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

}