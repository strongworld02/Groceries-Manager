import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
	createStaticNavigation,
	StaticParamList,
	useNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

import { defaultBackgroundColor, navbarHeight } from "./Constants";
import dataManager from "./app/DataManager";
import NavigationBar from "./app/components/NavigationBar";
import ProductsScreen from "./app/screens/ProductsScreen";
import RecipeScreen from "./app/screens/RecipeScreen";
import RecipesScreen from "./app/screens/RecipesScreen";
import ShoppingListScreen from "./app/screens/ShoppingListScreen";
import Text from "./app/components/NativeComponents/Text";
import UnitsScreen from "./app/screens/UnitsScreen";

const RootStack = createNativeStackNavigator({
	initialRouteName: "ShoppingCart",
	screens: {
		Products: {
			screen: ProductsScreen,
			options: {
				title: "Produkte",
				headerBackVisible: false,
				animation: "default",
			},
		},
		Recipe: {
			screen: RecipeScreen,
			options: {
				headerShown: false,
				animation: "flip",
			},
			initialParams: { name: "" },
		},
		Recipes: {
			screen: RecipesScreen,
			options: {
				title: "Rezepte",
				headerBackVisible: false,
				animation: "default",
			},
		},
		ShoppingCart: {
			screen: ShoppingListScreen,
			options: {
				title: "Schmeinkaufsliste",
				headerBackVisible: false,
				animation: "slide_from_left",
			},
		},
		Units: {
			screen: UnitsScreen,
			options: {
				title: "Einheiten",
				headerBackVisible: false,
				animation: "slide_from_right",
			},
		},
	},
	screenOptions: {
		contentStyle: {
			backgroundColor: defaultBackgroundColor,
		},
	},
});

declare global {
	namespace ReactNavigation {
		interface RootParamList extends StaticParamList<typeof RootStack> {}
	}
}

const Navigation = createStaticNavigation(RootStack);

export default function App() {
	const [loading, setLoading] = useState<boolean>(true);
	useEffect(() => {
		dataManager.readAll().then(() => {
			setLoading(false);
		});
	}, []);

	const navigationRef =
		useNavigationContainerRef<StaticParamList<typeof RootStack>>();
	return (
		<GestureHandlerRootView>
			<SafeAreaView style={styles.fullWindow}>
				{loading ? (
					<Text>Daten werden geladen...</Text>
				) : (
					<>
						<View style={{ flex: 1 }}>
							<Navigation ref={navigationRef} />
						</View>
						<View style={styles.navBarContainer}>
							<NavigationBar navigationRef={navigationRef} />
						</View>
					</>
				)}
			</SafeAreaView>
		</GestureHandlerRootView>
	);
}

const styles = StyleSheet.create({
	fullWindow: {
		flex: 1,
		justifyContent: "flex-end",
	},
	navBarContainer: {
		height: navbarHeight,
	},
});
