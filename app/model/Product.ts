// WARNING:
// Any change to properties (required, type, name, amount) requires changes to the validation during import as well!
type Product = {
	id: number;
	name: string;
	order: number;
	unitName: string;
	isSingle: boolean;
};

export default Product;
