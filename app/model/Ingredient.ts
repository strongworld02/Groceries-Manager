// WARNING:
// Any change to properties (required, type, name, amount) requires changes to the validation during import as well!
type Ingredient = {
	productId: number | null;
	productName: string | null;
	amount: number;
	unitName: string;
};

export default Ingredient;
