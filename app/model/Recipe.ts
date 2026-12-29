import { ImageSourcePropType } from "react-native";
import Ingredient from "./Ingredient";
import RecipeStep from "./RecipeStep";

// WARNING:
// Any change to properties (required, type, name, amount) requires changes to the validation during import as well!
type Recipe = {
	name: string;
	image?: ImageSourcePropType | undefined;
	ingredients: Ingredient[];
	source?: string | undefined;
	steps: RecipeStep[];
};

export default Recipe;
