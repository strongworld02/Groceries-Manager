import { globals } from "./app/DataManager";
import Ingredient from "./app/model/Ingredient";
import Recipe from "./app/model/Recipe";
import ShoppingItem from "./app/model/ShoppingItem";
import Unit from "./app/model/Unit";

/**
 * Creates a new list based on shoppingList with newItem added at the appropriate position.
 * @param shoppingList The current shopping list.
 * @param newItem The the item to add. May change as a side effect.
 * @returns
 */
export function addToShoppingList(
	shoppingList: ShoppingItem[],
	newItem: ShoppingItem,
): ShoppingItem[] {
	const newProduct = globals.products.get(newItem.productId);
	if (newProduct === undefined) {
		return [...shoppingList, newItem];
	}
	const indexExistingProduct = shoppingList.findIndex(
		(item) => item.productId === newItem.productId,
	);
	const list: ShoppingItem[] = [];
	let added: boolean = false;
	if (indexExistingProduct >= 0) {
		let newInLowestUnit: { amount: number; unitName: string } | null = null;
		// If there are no sources provided it gets added as an extra item (if necessary)
		const newSources =
			!newItem.sources || newItem.sources.length === 0
				? [
						newProduct.isSingle
							? "Extra"
							: `${newItem.amount.toLocaleString()} ${globals.units.get(newItem.unitName)?.displayName ?? newItem.unitName} Extra`,
					]
				: newItem.sources;

		// Add all irrelevant items back into the list
		for (let i = 0; i < indexExistingProduct; i++) {
			list.push(shoppingList[i]);
		}
		// Check if items can be combined and add everything else to the list
		for (let i = indexExistingProduct; i < shoppingList.length; i++) {
			if (added || shoppingList[i].productId !== newItem.productId) {
				list.push(shoppingList[i]);
				continue;
			}
			// If an existing shopping item is already checked then it should get added as a new item
			// so it won't immediately be checked under the new amount.
			// (If the new item is already check as well, then there is no reason not to combine them.)
			// Pinned items should also stay as a seperate entry.
			if (
				newItem.checked !== shoppingList[i].checked ||
				shoppingList[i].permanent
			) {
				list.push(shoppingList[i]);
				continue;
			}
			// Combine the items if they have the same unit:

			// Single items get added only once.
			// (if already checked, we allow multiple instances in the same list)
			if (newProduct.isSingle) {
				newItem.extra = newItem.extra || shoppingList[i].extra;
				newItem.permanent = newItem.permanent || shoppingList[i].permanent;
				// update sources
				// (It's possible that the sources from the new item could introduce amounts on a single item.)
				if (!!shoppingList[i].sources && shoppingList[i].sources!.length > 0) {
					// The previous entry already had sources, so we simply add the new ones as well.
					newItem.sources = shoppingList[i].sources!.concat(newSources);
				} else if (!!newItem.sources && newItem.sources.length > 0) {
					// We omit the "Extra" source unless other sources are present.
					// In this case we already had an invisible "Extra" source and now we have
					// another one, so we need to add the previously omitted "Extra".
					newItem.sources = ["Extra"].concat(newItem.sources);
				}
				list.push(newItem);
				added = true;
				continue;
			}

			let isSameUnit = false;
			if (shoppingList[i].unitName === newItem.unitName) {
				isSameUnit = true;
				newItem.amount += shoppingList[i].amount;
			} else {
				newInLowestUnit ??= getInLowestUnit(newItem.amount, newItem.unitName);
				const inLowestUnit = getInLowestUnit(
					shoppingList[i].amount,
					shoppingList[i].unitName,
				);
				if (newInLowestUnit.unitName === inLowestUnit.unitName) {
					isSameUnit = true;
					newItem.amount = newInLowestUnit.amount + inLowestUnit.amount;
					newItem.unitName = newInLowestUnit.unitName;
				}
			}

			if (isSameUnit) {
				// Update sources
				if (!!shoppingList[i].sources && shoppingList[i].sources!.length > 0) {
					// The previous entry already had sources, so we simply add the new ones as well.
					newItem.sources = shoppingList[i].sources!.concat(newSources);
				} else if (!!newItem.sources && newItem.sources.length > 0) {
					// We omit the "Extra" source unless other sources are present.
					// In this case we already had an invisible "Extra" source and now we have
					// another one, so we need to add the previously omitted "Extra".
					newItem.sources = [
						getSourceString(
							"Extra",
							shoppingList[i].amount,
							shoppingList[i].unitName,
						),
					].concat(newItem.sources);
				}

				// Update amount, unit and flags
				const inHighestUnit = getInHighestReasonableUnit(
					newItem.amount,
					newItem.unitName,
				);
				newItem.amount = inHighestUnit.amount;
				newItem.unitName = inHighestUnit.unitName;
				newItem.extra = newItem.extra || shoppingList[i].extra;
				newItem.permanent = newItem.permanent || shoppingList[i].permanent;
				list.push(newItem);
				added = true;
			} else {
				list.push(shoppingList[i]);
			}
		}
		if (!added) {
			list.splice(indexExistingProduct, 0, newItem);
		}
		return list;
	}

	shoppingList.forEach((item) => {
		const product = globals.products.get(item.productId);
		if (product === undefined) {
			list.push(item);
			return;
		}
		if (!added && newProduct.order < product.order) {
			list.push(newItem);
			added = true;
		}
		list.push(item);
	});
	if (!added) {
		list.push(newItem);
	}
	return list;
}

export function buildShoppingList(recipes: Recipe[]): ShoppingItem[] {
	const items = new Map<
		number,
		Map<string, { amount: number; sources: string[] }>
	>();
	recipes.forEach((r) => {
		r.ingredients.forEach((i) => {
			if (i.productId === null) {
				return;
			}
			const product = globals.products.get(i.productId);
			if (product === undefined) {
				return;
			}
			const lowestUnit = product.isSingle
				? { amount: 1, unitName: "" }
				: getInLowestUnit(i.amount, i.unitName);

			const entry = items.get(product.id);
			if (entry === undefined) {
				// first occurrence of this product
				const unitMap = new Map<
					string,
					{ amount: number; sources: string[] }
				>();
				unitMap.set(lowestUnit.unitName, {
					amount: lowestUnit.amount,
					sources: [
						product.isSingle
							? r.name // amount is fixed at one, so there's no need to include it
							: getSourceString(r.name, i.amount, i.unitName),
					],
				});
				items.set(product.id, unitMap);
			} else if (!product.isSingle) {
				// Product already exists with at least one unit
				let current = entry.get(lowestUnit.unitName);
				if (!current) {
					// This is the first occurrence of this unit
					current = { amount: lowestUnit.amount, sources: [] };
					entry.set(lowestUnit.unitName, current);
				} else {
					// this unit already exists -> update amount
					current.amount += lowestUnit.amount;
				}
				// update sources
				current.sources.push(getSourceString(r.name, i.amount, i.unitName));
			} else {
				// product with isSingle === true -> amount is fixed at one -> add only name to sources
				entry.get(lowestUnit.unitName)!.sources.push(r.name);
			}
		});
	});
	const shoppingList: (ShoppingItem & { order: number })[] = [];
	items.forEach((units, productId) => {
		const product = globals.products.get(productId)!;
		units.forEach((data, unitName) => {
			const inHighestUnit = getInHighestReasonableUnit(data.amount, unitName);
			shoppingList.push({
				productId: product.id,
				order: product.order,
				amount: inHighestUnit.amount,
				unitName: inHighestUnit.unitName,
				extra: false,
				checked: false,
				permanent: false,
				sources: data.sources,
			});
		});
	});
	shoppingList.sort((a, b) => a.order - b.order);
	return shoppingList.map((i) => ({
		productId: i.productId,
		amount: i.amount,
		unitName: i.unitName,
		extra: i.extra,
		checked: i.checked,
		permanent: i.permanent,
		sources: i.sources,
	}));
}

export function getIngredientText(ingredient: Ingredient): string {
	const product =
		ingredient.productId === null
			? null
			: globals.products.get(ingredient.productId);
	const productName = product?.name ?? ingredient.productName;
	const unitName =
		globals.units.get(ingredient.unitName)?.displayName ?? ingredient.unitName;

	return (
		(!!product &&
		product.isSingle &&
		unitName.length === 0 &&
		ingredient.amount <= 1
			? ""
			: `${ingredient.amount.toLocaleString()} `) +
		(unitName.length > 0 ? `${unitName} ` : "") +
		productName
	);
}

export function getInLowestUnit(
	amount: number,
	unitName: string,
): { amount: number; unitName: string } {
	let amountInLowestUnit = amount;
	let lowestUnitName = unitName;
	let lowerUnit: Unit | undefined = undefined;
	for (const [_, u] of globals.units) {
		if (
			u.nextHigherUnitName !== undefined &&
			u.nextHigherUnitName === lowestUnitName
		) {
			lowerUnit = u;
			break;
		}
	}
	while (
		lowerUnit !== undefined &&
		lowerUnit.amountForNextHigherUnit !== undefined
	) {
		amountInLowestUnit = amountInLowestUnit * lowerUnit.amountForNextHigherUnit;
		lowestUnitName = lowerUnit.name;
		lowerUnit = undefined;
		for (const [_, u] of globals.units) {
			if (
				u.nextHigherUnitName !== undefined &&
				u.nextHigherUnitName === lowestUnitName
			) {
				lowerUnit = u;
				break;
			}
		}
	}
	return { amount: amountInLowestUnit, unitName: lowestUnitName };
}

export function getInHighestReasonableUnit(
	amount: number,
	unitName: string,
): { amount: number; unitName: string; unitDisplayName: string } {
	let currentUnit = globals.units.get(unitName);
	if (
		currentUnit === undefined ||
		currentUnit.amountForNextHigherUnit === undefined ||
		currentUnit.nextHigherUnitName === undefined
	) {
		return {
			amount: amount,
			unitName: unitName,
			unitDisplayName:
				currentUnit === undefined ? unitName : currentUnit.displayName,
		};
	}
	let amountInHighestUnit = amount;
	let higherUnit = globals.units.get(currentUnit.nextHigherUnitName);
	while (
		higherUnit !== undefined &&
		amountInHighestUnit >= currentUnit.amountForNextHigherUnit!
	) {
		const amountInNextUnit =
			amountInHighestUnit /
			(currentUnit.amountForNextHigherUnit === 0
				? 1
				: currentUnit.amountForNextHigherUnit!);
		const decimals = amountInNextUnit % 1;
		if (
			decimals !== 0 &&
			decimals !== 0.25 &&
			decimals !== 0.5 &&
			decimals !== 0.75
		) {
			break;
		}
		amountInHighestUnit = amountInNextUnit;
		currentUnit = higherUnit;
		higherUnit =
			currentUnit.nextHigherUnitName === undefined ||
			currentUnit.amountForNextHigherUnit === undefined
				? undefined
				: globals.units.get(currentUnit.nextHigherUnitName);
	}
	return {
		amount: amountInHighestUnit,
		unitName: currentUnit.name,
		unitDisplayName: currentUnit.displayName,
	};
}

export function compareIngredients(a: Ingredient, b: Ingredient): number {
	return (
		(a.productId !== null
			? globals.products.get(a.productId)?.name
			: a.productName) ?? ""
	).localeCompare(
		(b.productId !== null
			? globals.products.get(b.productId)?.name
			: b.productName) ?? "",
		undefined,
		{ sensitivity: "base" },
	);
}

function getSourceString(
	source: string,
	amount: number,
	unitName: string,
): string {
	const unit = globals.units.get(unitName)?.displayName ?? unitName;
	return (
		source +
		" (" +
		amount.toLocaleString() +
		(unit.length > 0 ? ` ${unit}` : "") +
		")"
	);
}
