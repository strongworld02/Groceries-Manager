type ShoppingItem = {
	productId: number;
	amount: number;
	unitName: string;
	extra: boolean;
	checked: boolean;
	permanent: boolean;
	sources?: string[];
};

export default ShoppingItem;
