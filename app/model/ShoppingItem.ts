// WARNING:
// Any change to properties (required, type, name, amount) requires changes to the validation during import as well!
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
