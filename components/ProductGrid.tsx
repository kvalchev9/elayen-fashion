import ProductCard from "./ProductCard";


type Product = {
  id: number;
  name: string;
  price: number;
  oldPrice: number | null;
  image: string;
  category: string;
  description: string | null;
  stock: number;
  createdAt: Date;
};



type ProductGridProps = {
  products: Product[];
};



export default function ProductGrid({
  products,
}: ProductGridProps) {


  if (products.length === 0) {

    return (
      <p className="text-lg text-gray-500">
        Няма намерени продукти.
      </p>
    );

  }



  return (

    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">


      {products.map((product) => (


        <ProductCard

          key={product.id}

          id={product.id}

          title={product.name}

          price={product.price}

          oldPrice={product.oldPrice}

          image={product.image}
          stock={product.stock}

        />


      ))}


    </div>

  );
}