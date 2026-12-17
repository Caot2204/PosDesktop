import type ProductOfDiscount from "../../model/ProductOfDiscount";
import type Discount from "../../model/Discount";

export interface IDiscountDataSource {

    getAllDiscounts(): Promise<Discount[]>;

    getDiscountsOfProduct(productCode: string): Promise<Discount[]>;

    getDiscountById(discountId: number): Promise<Discount>;

    saveDiscount(discount: Discount): Promise<void>;

    updateDiscount(discount: Discount): Promise<void>;

    deleteDiscount(discountId: number): Promise<void>;

}