import { useLayoutEffect, useState } from "react";
import {
	FlatList,
	ListRenderItem,
	ListRenderItemInfo,
	Pressable,
	StyleProp,
	TextStyle,
	View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { CircleQuestionMark, Pin } from "lucide-react-native";

import dataManager, { globals } from "../DataManager";
import { addToShoppingList } from "../../Utils";
import Ingredient from "../model/Ingredient";
import ShoppingItem from "../model/ShoppingItem";
import Button from "../components/NativeComponents/Button";
import Modal, {
	defaultModalBackdropColor,
} from "../components/NativeComponents/Modal";
import Text from "../components/NativeComponents/Text";
import TextInput from "../components/NativeComponents/TextInput";
import EditIngredient from "../components/Recipes/EditIngredient";

const ShoppingListScreen = () => {
	const [shoppingList, setShoppingList] = useState<ShoppingItem[]>([
		...globals.shoppingList,
	]);
	const [addOpen, setAddOpen] = useState<boolean>(false);

	const navigation = useNavigation();
	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<Button
					type="add"
					onPress={() => {
						setAddOpen(true);
					}}
				/>
			),
		});
	}, [navigation]);

	const add = async (ingredient: Ingredient) => {
		if (ingredient.productId === null) {
			return;
		}
		const shoppingItem: ShoppingItem = {
			amount: ingredient.amount,
			checked: false,
			extra: true,
			permanent: false,
			productId: ingredient.productId,
			unitName: ingredient.unitName,
		};
		const list = addToShoppingList(shoppingList, shoppingItem);
		await dataManager.writeShoppingList(list);
		setAddOpen(false);
		setShoppingList(list);
	};

	const amountChanged = async (index: number, amount: number) => {
		if (amount <= 0) {
			const filtered = shoppingList.filter((_, i) => i !== index);
			await dataManager.writeShoppingList(filtered);
			setShoppingList(filtered);
			return;
		}
		const copy = [...shoppingList];
		const current = copy[index];
		copy[index] = { ...current, amount: amount };
		await dataManager.writeShoppingList(copy);
		setShoppingList(copy);
	};

	const checkedChanged = async (index: number) => {
		const copy = [...shoppingList];
		const current = copy[index];
		copy[index] = { ...current, checked: !current.checked };
		await dataManager.writeShoppingList(copy);
		setShoppingList(copy);
	};

	const complete = async () => {
		const list: ShoppingItem[] = [];
		shoppingList.forEach((item) => {
			if (item.permanent) {
				list.push({ ...item, checked: false });
			} else if (!item.checked) {
				list.push(item);
			}
		});
		await dataManager.writeShoppingList(list);
		setShoppingList(list);
	};

	const pinChanged = async (index: number) => {
		const copy = [...shoppingList];
		const current = copy[index];
		copy[index] = { ...current, permanent: !current.permanent };
		await dataManager.writeShoppingList(copy);
		setShoppingList(copy);
	};

	const item: ListRenderItem<ShoppingItem> = ({
		item,
		index,
	}: ListRenderItemInfo<ShoppingItem>) => {
		return (
			<View
				style={{
					flex: 1,
					flexDirection: "row",
					paddingHorizontal: 8,
					paddingVertical: 4,
					justifyContent: "space-between",
				}}
			>
				<View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
					<Pressable
						onPress={async () => {
							await checkedChanged(index);
						}}
					>
						<View
							style={{
								flexDirection: "row",
								marginRight: 4,
							}}
						>
							<Text>{"["}</Text>
							<View
								style={{
									opacity: item.checked ? 100 : 0,
									paddingLeft: 1,
									paddingRight: 1,
								}}
							>
								<Text>{"X"}</Text>
							</View>
							<Text>{"]"}</Text>
						</View>
					</Pressable>
					<ItemText
						item={item}
						onAmountChanged={async (amount) => {
							await amountChanged(index, amount);
						}}
						onCheck={async () => {
							await checkedChanged(index);
						}}
						onPin={async () => {
							await pinChanged(index);
						}}
					/>
				</View>
				{!!item.sources && item.sources.length > 0 && (
					<SourcesDisplay item={item} />
				)}
				{item.permanent && (
					<Pressable
						onPress={async () => {
							await pinChanged(index);
						}}
					>
						<Pin />
					</Pressable>
				)}
			</View>
		);
	};

	return (
		<View style={{ flex: 1 }}>
			<FlatList
				data={shoppingList}
				renderItem={item}
				keyExtractor={(_, i) => i.toString()}
			/>

			<View style={{ padding: 8 }}>
				<Button
					disabled={shoppingList.every((item) => !item.checked)}
					type="button"
					title="Einkauf abgeschlossen"
					onPress={complete}
				/>
			</View>

			<Modal isOpen={addOpen} close={() => setAddOpen(false)}>
				<EditIngredient add={add} backdropColor={defaultModalBackdropColor} />
			</Modal>
		</View>
	);
};

const ItemText = ({
	fontSize = 20,
	fontWeight,
	item,
	noTextDecoration,
	onAmountChanged,
	onCheck,
	onPin,
}: {
	fontSize?: number;
	fontWeight?: TextStyle["fontWeight"];
	item: ShoppingItem;
	noTextDecoration?: boolean;
	onAmountChanged?: (newAmount: number) => Promise<void>;
	onCheck?: () => Promise<void>;
	onPin?: () => Promise<void>;
}) => {
	const [newAmount, setNewAmount] = useState<number | null>(null);

	const product = globals.products.get(item.productId);
	const productName = product?.name ?? "";
	const unitName =
		!!product && product.isSingle
			? ""
			: (globals.units.get(item.unitName)?.displayName ?? item.unitName);

	const textStyle: StyleProp<TextStyle> =
		!noTextDecoration && item.checked && newAmount === null
			? {
					textDecorationLine: "line-through",
				}
			: undefined;

	return (
		<View style={{ flexDirection: "row", alignItems: "center" }}>
			{newAmount !== null && onAmountChanged !== undefined ? (
				<View
					style={{ flexDirection: "row", alignItems: "center", marginRight: 4 }}
				>
					<View style={{ width: 90, flexDirection: "row" }}>
						<View style={{ flex: 1 }}>
							<TextInput
								autoFocus
								value={newAmount.toString()}
								onBlur={() => setNewAmount(null)}
								onChangeText={(t) => {
									const asNumber = Number(t);
									setNewAmount(Number.isNaN(asNumber) ? 0 : asNumber);
								}}
								onSubmitEditing={async (e) => {
									const asNumber = Number(e.nativeEvent.text);
									await onAmountChanged(asNumber);
								}}
								keyboardType="numeric"
							/>
						</View>
					</View>
					{unitName.length > 0 && (
						<View style={{ marginLeft: 4 }}>
							<Text>{unitName}</Text>
						</View>
					)}
				</View>
			) : (
				(!product || !product.isSingle) &&
				item.amount > 0 && (
					<Pressable
						onPress={onCheck}
						onLongPress={
							onAmountChanged !== undefined
								? () => setNewAmount(item.amount)
								: undefined
						}
					>
						<Text fontSize={fontSize} fontWeight={fontWeight} style={textStyle}>
							{`${item.amount.toLocaleString()} ` +
								(unitName.length > 0 ? `${unitName} ` : "")}
						</Text>
					</Pressable>
				)
			)}
			<Pressable onPress={onCheck} onLongPress={onPin}>
				<Text fontSize={fontSize} fontWeight={fontWeight} style={textStyle}>
					{productName}
				</Text>
			</Pressable>
		</View>
	);
};

const SourcesDisplay = ({ item }: { item: ShoppingItem }) => {
	const [open, setOpen] = useState<boolean>(false);
	return (
		<>
			<Pressable onPress={() => setOpen(true)}>
				<CircleQuestionMark />
			</Pressable>
			<Modal
				backdropColor={defaultModalBackdropColor}
				close={() => setOpen(false)}
				isOpen={open}
			>
				<View
					style={{
						padding: 10,
						backgroundColor: "#a0a0a0",
						borderBottomColor: "black",
						borderBottomWidth: 1,
						flexDirection: "row",
					}}
				>
					<ItemText
						fontSize={28}
						fontWeight={500}
						item={item}
						noTextDecoration
					/>
					<Text fontSize={28} fontWeight={500}>
						{":"}
					</Text>
				</View>
				<View
					style={{
						paddingTop: 10,
						paddingStart: 14,
						paddingEnd: 14,
						paddingBottom: 8,
						backgroundColor: "#a0a0a0",
					}}
				>
					{item.sources?.map((s, i) => (
						<Text key={i} fontSize={20}>
							{"‣  " + s}
						</Text>
					))}
				</View>
			</Modal>
		</>
	);
};

export default ShoppingListScreen;
