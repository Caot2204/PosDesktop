import ProductOfDiscount from "./ProductOfDiscount";

export default class Discount {
    id?: number;
    discountPercent: number;
    isGeneral: boolean;
    products?: ProductOfDiscount[];

    constructor(discountPercent: number, isGeneral: boolean, id?: number, products?: ProductOfDiscount[]) {
        this.discountPercent = discountPercent;
        this.isGeneral = isGeneral;
        if (id) this.id = id;
        if (products) this.products = products;
    }
}