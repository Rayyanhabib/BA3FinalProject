from table_io import read_table

df = read_table("data/processed/fresh_clean.csv")
print(df["split"].value_counts())
