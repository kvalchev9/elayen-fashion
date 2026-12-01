import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-session";
export const dynamic="force-dynamic";
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,{params}:Context){
 if(!await isAdminRequest(request))return NextResponse.json({error:"Нямате достъп."},{status:403});
 const id=Number((await params).id);
 if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({error:"Невалидна поръчка."},{status:400});
 const notes=await prisma.orderPrivateNote.findMany({where:{orderId:id},orderBy:{createdAt:"desc"},select:{id:true,body:true,createdAt:true,customer:{select:{name:true,email:true}}}});
 return NextResponse.json({notes},{headers:{"Cache-Control":"no-store"}});
}