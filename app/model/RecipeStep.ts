import Ingredient from "./Ingredient";

// WARNING:
// Any change to properties (required, type, name, amount) requires changes to the validation during import as well!
type RecipeStep = {
	number: number;
	ingredients?: Ingredient[] | undefined;
	instruction: string;
};

export default RecipeStep;
