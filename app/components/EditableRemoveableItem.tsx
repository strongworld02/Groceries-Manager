import { PropsWithChildren, useRef } from "react";
import { TouchableOpacity } from "react-native";
import { SwipeableItemImperativeRef } from "react-native-swipeable-item";
import RemoveableItem, { RemoveableItemProps } from "./RemoveableItem";
import { PencilLine } from "lucide-react-native/icons";

type EditableRemoveableItemProps<T> = RemoveableItemProps<T> & {
	onEdit: () => void;
};

const EditableRemoveableItem = <T extends {}>({
	children,
	iconSize = 40,
	onEdit,
	renderUnderlayRight,
	swipeRightAction,
	...props
}: PropsWithChildren<EditableRemoveableItemProps<T>>) => {
	const ref = useRef<SwipeableItemImperativeRef>(null);
	return (
		<RemoveableItem
			{...props}
			ref={ref}
			renderUnderlayRight={
				renderUnderlayRight === undefined
					? ({ close }) => (
							<TouchableOpacity
								style={{
									alignItems: "flex-start",
									backgroundColor: "#d8eef5",
									flex: 1,
									justifyContent: "center",
									paddingLeft: 69,
								}}
								onPress={() => {
									onEdit();
									requestAnimationFrame(() => close());
								}}
							>
								<PencilLine size={iconSize > 5 ? iconSize - 2 : iconSize} />
							</TouchableOpacity>
						)
					: renderUnderlayRight
			}
			swipeRightAction={
				swipeRightAction === undefined
					? async () => {
							onEdit();
							requestAnimationFrame(() => ref.current?.close());
						}
					: swipeRightAction
			}
		>
			{children}
		</RemoveableItem>
	);
};

export default EditableRemoveableItem;
