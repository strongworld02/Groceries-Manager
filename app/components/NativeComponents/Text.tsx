import { PropsWithChildren } from "react";
import { Text as NativeText, StyleProp, TextStyle } from "react-native";

const Text = ({
	children,
	fontSize = 18,
	fontWeight,
	numberOfLines,
	style,
}: PropsWithChildren<{
	fontSize?: number | undefined;
	fontWeight?: TextStyle["fontWeight"];
	numberOfLines?: number | undefined;
	style?: StyleProp<TextStyle> | undefined;
}>) => {
	const explicitStyles = { fontSize: fontSize, fontWeight: fontWeight };
	return (
		<NativeText
			numberOfLines={numberOfLines}
			style={style === undefined ? explicitStyles : [explicitStyles, style]}
		>
			{children}
		</NativeText>
	);
};

export default Text;
