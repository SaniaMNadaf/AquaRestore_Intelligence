PARAMETER_ALIASES = {
    "ph": "pH",
    "do": "DO",
    "bod": "BOD",
    "cod": "COD",
    "temperature": "temperature",
    "turbidity": "turbidity",
    "tds": "TDS",
    "coliform": "coliform",
}

UNIT_ALIASES = {
    "ph": {"ph": "pH"},
    "do": {
        "mg/l": "mg/L",
        "mg l-1": "mg/L",
        "g/m3": "g/m³",
        "g/m³": "g/m³",
    },
    "bod": {
        "mg/l": "mg/L",
        "mg l-1": "mg/L",
        "g/m3": "g/m³",
        "g/m³": "g/m³",
    },
    "cod": {
        "mg/l": "mg/L",
        "mg l-1": "mg/L",
        "g/m3": "g/m³",
        "g/m³": "g/m³",
    },
    "temperature": {
        "c": "°C",
        "°c": "°C",
        "degc": "°C",
        "celsius": "°C",
        "f": "°F",
        "°f": "°F",
        "degf": "°F",
        "fahrenheit": "°F",
    },
    "turbidity": {"ntu": "NTU"},
    "tds": {
        "mg/l": "mg/L",
        "mg l-1": "mg/L",
        "g/m3": "g/m³",
        "g/m³": "g/m³",
    },
    "coliform": {
        "cfu/100ml": "CFU/100 mL",
        "cfu/100 ml": "CFU/100 mL",
        "mpn/100ml": "MPN/100 mL",
        "mpn/100 ml": "MPN/100 mL",
    },
}


def normalize_parameter(value: str) -> str:
    parameter = PARAMETER_ALIASES.get(value.strip().casefold())
    if parameter is None:
        raise ValueError(
            "Parameter must be one of pH, DO, BOD, COD, temperature, "
            "turbidity, TDS, or coliform"
        )
    return parameter


def normalize_unit(parameter: str, value: str) -> str:
    unit = UNIT_ALIASES[parameter.casefold()].get(value.strip().casefold())
    if unit is None:
        raise ValueError(f"Unit is not supported for parameter {parameter}")
    return unit


def comparison_value(parameter: str, value: float, unit: str) -> float:
    if unit == "g/m³":
        return value
    if parameter == "temperature" and unit == "°F":
        return (value - 32) * 5 / 9
    return value


def comparison_unit(parameter: str, unit: str) -> str | None:
    if unit == "g/m³":
        return "mg/L"
    if parameter == "temperature" and unit == "°F":
        return "°C"
    return unit
