import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDocumentAsync } from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import {
	isAvailableAsync as isSharingAvailableAsync,
	shareAsync,
} from "expo-sharing";
import Ingredient from "./model/Ingredient";
import Product from "./model/Product";
import Recipe from "./model/Recipe";
import RecipeStep from "./model/RecipeStep";
import ShoppingItem from "./model/ShoppingItem";
import Unit from "./model/Unit";

type GlobalObjectCollection = {
	products: Map<number, Product>;
	recipes: Recipe[];
	selectedRecipes: Set<string>;
	shoppingList: ShoppingItem[];
	units: Map<string, Unit>;
};

export const globals: GlobalObjectCollection = {
	products: new Map<number, Product>(),
	recipes: [],
	selectedRecipes: new Set<string>(),
	shoppingList: [],
	units: new Map<string, Unit>(),
};

const dataManager = {
	async importAppData(): Promise<void> {
		const result = await getDocumentAsync({
			type: "application/json",
			copyToCacheDirectory: true,
		});

		if (result.canceled) {
			return;
		}
		const file = new File(result.assets[0].uri);
		const json = await file.text();
		const data = JSON.parse(json);

		// Validate Units
		let units: Unit[] = [];
		if ("units" in data && Array.isArray(data.units) && data.units.length > 0) {
			units = validateUnits(data.units);
		}

		// Validate products
		let products = new Map<number, Product>();
		if (
			"products" in data &&
			Array.isArray(data.products) &&
			data.products.length > 0
		) {
			products = validateProducts(data.products);
		}

		// Validate Recipes
		// (May only be imported if products were imported to prevent id mismatch.)
		let recipes: Recipe[] = [];
		if (
			products.size > 0 &&
			"recipes" in data &&
			Array.isArray(data.recipes) &&
			data.recipes.length > 0
		) {
			recipes = validateRecipes(data.recipes, products);
		}

		// Read selected recipes
		// (May only be imported if recipes were imported to prevent invalid list.)
		const selectedRecipes: string[] = [];
		if (
			recipes.length > 0 &&
			"selectedRecipes" in data &&
			Array.isArray(data.selectedRecipes) &&
			data.selectedRecipes.length > 0
		) {
			(data.selectedRecipes as any[]).forEach((element) => {
				if (
					typeof element === "string" &&
					recipes.some((r) => r.name === element)
				) {
					selectedRecipes.push(element);
				}
			});
		}

		// Validate Shopping List
		// (May only be imported if products were imported to prevent id mismatch.)
		let shoppingList: ShoppingItem[] = [];
		if (
			products.size > 0 &&
			"shoppingList" in data &&
			Array.isArray(data.shoppingList) &&
			data.shoppingList.length > 0
		) {
			shoppingList = validateShoppingList(data.shoppingList, products);
		}

		if (units.length > 0) {
			await dataManager.writeUnits(units);
		}
		if (products.size > 0) {
			await dataManager.writeProducts([...products.values()]);
			await dataManager.writeRecipes(recipes);
			await dataManager.writeSelectedRecipes(selectedRecipes);
			await dataManager.writeShoppingList(shoppingList);
		}
	},

	async exportAppData(): Promise<void> {
		const data = {
			products: [...globals.products.values()],
			recipes: globals.recipes,
			selectedRecipes: [...globals.selectedRecipes.keys()],
			shoppingList: globals.shoppingList,
			units: [...globals.units.values()],
		};
		const json = JSON.stringify(data);
		const file = new File(Paths.cache, "Schmeinkaufsliste.json");
		file.write(json);
		if (await isSharingAvailableAsync()) {
			await shareAsync(file.uri, {
				mimeType: "application/json",
				dialogTitle: "App Daten exportieren",
			});
		}
	},

	async readAll(): Promise<void> {
		const rawUnits = await AsyncStorage.getItem("units");
		if (rawUnits !== null) {
			const units = JSON.parse(rawUnits) as Unit[];
			globals.units = units.reduce(
				(map, unit) => map.set(unit.name, unit),
				new Map<string, Unit>(),
			);
		}
		const rawProducts = await AsyncStorage.getItem("products");
		if (rawProducts !== null) {
			const products = JSON.parse(rawProducts) as Product[];
			globals.products = products.reduce(
				(map, product) => map.set(product.id, product),
				new Map<number, Product>(),
			);
		}
		const rawRecipes = await AsyncStorage.getItem("recipes");
		if (rawRecipes !== null) {
			globals.recipes = JSON.parse(rawRecipes) as Recipe[];
		}
		const rawSelectedRecipes = await AsyncStorage.getItem("selectedRecipes");
		if (rawSelectedRecipes !== null) {
			globals.selectedRecipes = new Set<string>(
				JSON.parse(rawSelectedRecipes) as string[],
			);
		}
		const rawShoppingList = await AsyncStorage.getItem("shoppingList");
		if (rawShoppingList !== null) {
			globals.shoppingList = JSON.parse(rawShoppingList) as ShoppingItem[];
		}
	},

	async writeProducts(products: Product[]) {
		await AsyncStorage.setItem("products", JSON.stringify(products));
		globals.products = products.reduce(
			(map, product) => map.set(product.id, product),
			new Map<number, Product>(),
		);
	},

	async writeRecipes(recipes: Recipe[]) {
		await AsyncStorage.setItem("recipes", JSON.stringify(recipes));
		globals.recipes = recipes;
	},

	async writeSelectedRecipes(selectedRecipes: string[]) {
		await AsyncStorage.setItem(
			"selectedRecipes",
			JSON.stringify(selectedRecipes),
		);
		globals.selectedRecipes = new Set<string>(selectedRecipes);
	},

	async writeShoppingList(shoppingList: ShoppingItem[]) {
		await AsyncStorage.setItem("shoppingList", JSON.stringify(shoppingList));
		globals.shoppingList = shoppingList;
	},

	async writeUnits(units: Unit[]) {
		await AsyncStorage.setItem("units", JSON.stringify(units));
		globals.units = units.reduce(
			(map, unit) => map.set(unit.name, unit),
			new Map<string, Unit>(),
		);
	},
};

const validateIngredients = (
	potentialIngredients: any[],
	products: Map<number, Product>,
): Ingredient[] => {
	const ingredients: Ingredient[] = [];
	potentialIngredients.forEach((element) => {
		const hasProductId = typeof element.productId === "number";
		if (
			(!hasProductId && typeof element.productName !== "string") ||
			(hasProductId && !products.has(element.productId)) ||
			typeof element.amount !== "number" ||
			typeof element.unitName !== "string"
		) {
			return;
		}
		ingredients.push({
			amount: element.amount,
			productId: hasProductId ? element.productId : null,
			productName: hasProductId ? null : element.productName,
			unitName: element.unitName,
		});
	});
	return ingredients;
};

const validateProducts = (potentialProducts: any[]): Map<number, Product> => {
	const products = new Map<number, Product>();
	potentialProducts.forEach((element, index) => {
		if (
			typeof element.id !== "number" ||
			typeof element.name !== "string" ||
			typeof element.unitName !== "string"
		) {
			return;
		}
		const product: Product = {
			id: element.id,
			name: element.name,
			unitName: element.unitName,
			isSingle: false,
			order: index,
		};
		if (typeof element.isSingle === "boolean") {
			product.isSingle = element.isSingle;
		}
		if (typeof element.order === "number") {
			product.order = element.order;
		}
		products.set(product.id, product);
	});
	return products;
};

const validateRecipes = (
	potentialRecipes: any[],
	products: Map<number, Product>,
): Recipe[] => {
	const recipes: Recipe[] = [];
	potentialRecipes.forEach((element) => {
		if (typeof element.name !== "string") {
			return;
		}
		const recipe: Recipe = {
			name: element.name,
			ingredients: [],
			steps: [],
		};
		if (
			element.image !== undefined &&
			typeof element.image.uri === "string" &&
			element.image.uri.startsWith("data:image/")
		) {
			const indexSemicolon = (element.image.uri as string).indexOf(";", 12);
			if (
				indexSemicolon > 0 &&
				(element.image.uri as string).startsWith("base64,", indexSemicolon + 1)
			) {
				recipe.image = element.image;
			}
		}
		if (typeof element.source === "string") {
			recipe.source = element.source;
		}

		// Verify ingredients
		if (
			"ingredients" in element &&
			Array.isArray(element.ingredients) &&
			element.ingredients.length > 0
		) {
			recipe.ingredients = validateIngredients(
				element.ingredients as any[],
				products,
			);
		}

		if (
			"steps" in element &&
			Array.isArray(element.steps) &&
			element.steps.length > 0
		) {
			recipe.steps = validateRecipeSteps(element.steps as any[], products);
		}
		recipes.push(recipe);
	});
	return recipes;
};

const validateRecipeSteps = (
	potentialRecipeSteps: any[],
	products: Map<number, Product>,
): RecipeStep[] => {
	const steps: RecipeStep[] = [];
	potentialRecipeSteps.forEach((element) => {
		if (
			typeof element.instruction !== "string" ||
			typeof element.number !== "number"
		) {
			return;
		}
		const step: RecipeStep = {
			instruction: element.instruction,
			number: element.number,
		};
		if (
			"ingredients" in element &&
			Array.isArray(element.ingredients) &&
			element.ingredients.length > 0
		) {
			step.ingredients = validateIngredients(
				element.ingredients as any[],
				products,
			);
			if (step.ingredients.length === 0) {
				step.ingredients = undefined;
			}
		}
		steps.push(step);
	});
	return steps;
};

const validateShoppingList = (
	potentialShoppingItems: any[],
	products: Map<number, Product>,
): ShoppingItem[] => {
	const shoppingList: ShoppingItem[] = [];
	potentialShoppingItems.forEach((element) => {
		if (
			typeof element.productId !== "number" ||
			!products.has(element.productId) ||
			typeof element.amount !== "number" ||
			typeof element.unitName !== "string"
		) {
			return;
		}
		const item: ShoppingItem = {
			amount: element.amount,
			checked: false,
			extra: true,
			permanent: false,
			productId: element.productId,
			unitName: element.unitName,
		};
		if (typeof element.extra === "boolean") {
			item.extra = element.extra;
		}
		if (typeof element.checked === "boolean") {
			item.checked = element.checked;
		}
		if (typeof element.permanent === "boolean") {
			item.permanent = element.permanent;
		}
		if (
			"sources" in element &&
			Array.isArray(element.sources) &&
			element.sources.length > 0
		) {
			item.sources = [];
			(element.sources as any[]).forEach((s) => {
				if (typeof s === "string") {
					item.sources!.push(s);
				}
			});
			if (item.sources.length === 0) {
				item.sources = undefined;
			}
		}
		shoppingList.push(item);
	});
	return shoppingList;
};

const validateUnits = (potentialUnits: any[]): Unit[] => {
	const units: Unit[] = [];
	const requiredUnitNames: string[] = [];
	potentialUnits.forEach((element) => {
		// Validate every entry is valid
		if (
			typeof element.displayName !== "string" ||
			typeof element.name !== "string"
		) {
			return;
		}
		const unit: Unit = {
			displayName: element.displayName,
			name: element.name,
		};
		if (
			typeof element.nextHigherUnitName === "string" &&
			typeof element.amountForNextHigherUnit === "number"
		) {
			unit.nextHigherUnitName = element.nextHigherUnitName;
			unit.amountForNextHigherUnit = element.amountForNextHigherUnit;
			requiredUnitNames.push(element.nextHigherUnitName);
		}
		units.push(unit);
	});

	// Validate every "nextHigherUnitName" exists
	requiredUnitNames.forEach((unitName) => {
		if (units.some((u) => u.name === unitName)) {
			return;
		}
		units.forEach((u) => {
			if (u.nextHigherUnitName === unitName) {
				u.nextHigherUnitName = undefined;
				u.amountForNextHigherUnit = undefined;
			}
		});
	});
	return units;
};

export default dataManager;
