import { getCountries } from "../../../_lib/data-service";
import FormSelect from "../../_components/FormSelect";

async function SelectCountry({ defaultCountry, name, id, className }) {
  const countries = await getCountries();

  const flag =
    countries.find(
      (country) => country.name.toLowerCase() === defaultCountry?.toLowerCase(),
    )?.flag ?? "";

  return (
    <FormSelect
      key={defaultCountry}
      name={name}
      id={id}
      defaultValue={`${defaultCountry}%${flag}`}
      className={className}
    >
      <option value="">Select country...</option>

      {countries.map((country) => (
        <option key={country.name} value={`${country.name}%${country.flag}`}>
          {country.flag} {country.name}
        </option>
      ))}
    </FormSelect>
  );
}

export default SelectCountry;
