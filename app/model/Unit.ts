// WARNING:
// Any change to properties (required, type, name, amount) requires changes to the validation during import as well!
type Unit = {
	name: string;
	displayName: string;
	nextHigherUnitName?: string | undefined;
	amountForNextHigherUnit?: number | undefined;
};

export default Unit;
