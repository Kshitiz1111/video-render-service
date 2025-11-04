import { GraphQLScalarType, Kind } from 'graphql';

/**
 * JSON scalar type for GraphQL.
 * Allows passing arbitrary JSON objects in GraphQL queries/mutations.
 */
const JSONScalar = new GraphQLScalarType({
  name: 'JSON',
  description: 'JSON scalar type',
  serialize(value) {
    return value;
  },
  parseValue(value) {
    return value;
  },
  parseLiteral(ast) {
    // Handle different AST node types
    switch (ast.kind) {
      case Kind.STRING:
      case Kind.BOOLEAN:
        return ast.value;
      case Kind.INT:
        return parseInt(ast.value, 10);
      case Kind.FLOAT:
        return parseFloat(ast.value);
      case Kind.OBJECT:
        const obj: any = {};
        ast.fields.forEach((field) => {
          obj[field.name.value] = JSON.parse(JSON.stringify(field.value));
        });
        return obj;
      case Kind.LIST:
        return ast.values.map((val) => JSON.parse(JSON.stringify(val)));
      default:
        return null;
    }
  },
});

export default {
  JSON: JSONScalar,
};

