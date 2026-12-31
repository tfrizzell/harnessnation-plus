/**
 * Represents the application's user-configurable settings.
 */
export interface Settings {
    /** Settings related to stallion management and registration. */
    stallions: {
        /** Settings for managing stallions and their stud fees. */
        management: StallionManagementSettings;

        /** Settings for stallion registry and bloodline searches. */
        registry: StallionRegistrySettings;
    };
}

/**
 * Settings related to stallion management.
 */
export interface StallionManagementSettings {
    /** The formula used to calculate stallion stud fees. */
    formula: StudFeeFormula;
}

/**
 * Settings related to the stallion registry.
 */
export interface StallionRegistrySettings {
    /** Whether bloodline searches are enabled. */
    bloodlineSearch: boolean;

    /** The maximum number of generations to include in bloodline searches. */
    maxGenerations: number;
}

/**
 * Defines the available formulas for calculating stallion stud fees.
 */
export enum StudFeeFormula {
    /** Uses the Apex stud fee formula. */
    Apex = 'FORMULA_APEX',

    /** Uses the Ridge stud fee formula. */
    Ridge = 'FORMULA_RIDGE',
}

/**
 * Provides the default application settings.
 */
export const defaultSettings: Settings = {
    stallions: {
        management: {
            formula: StudFeeFormula.Apex,
        },
        registry: {
            bloodlineSearch: true,
            maxGenerations: 4,
        },
    },
};