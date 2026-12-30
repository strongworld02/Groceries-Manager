import { getIngredientText } from "../../../Utils";
import Ingredient from "../../model/Ingredient";
import Text from "../NativeComponents/Text";

const IngredientText = ({ ingredient }: { ingredient: Ingredient }) => {
	return <Text>{getIngredientText(ingredient)}</Text>;
};

export default IngredientText;
