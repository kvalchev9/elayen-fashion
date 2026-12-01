import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerId } from "@/lib/customer-auth";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, { params }: Context) {
 const customerId=await getCustomerId();
 if(!customerId)return NextResponse.json({error:"Моля, влез в профила си."},{status:401});
 const id=Number((await params).id);
 if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({error:"Невалидна поръчка."},{status:400});
 const order=await prisma.order.findFirst({where:{id,customerId},select:{id:true,name:true,total:true,status:true,createdAt:true,products:true,courier:true,deliveryType:true,city:true,address:true}});
 if(!order)return NextResponse.json({error:"Поръчката не е намерена."},{status:404});
 const notes=await prisma.orderPrivateNote.findMany({where:{orderId:id,customerId},select:{id:true},orderBy:{createdAt:"desc"}});
 return NextResponse.json({order,privateNoteCount:notes.length},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request,{params}:Context){
 const customerId=await getCustomerId();
 if(!customerId)return NextResponse.json({error:"Моля, влез в профила си."},{status:401});
 const id=Number((await params).id);
 if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({error:"Невалидна поръчка."},{status:400});
 const order=await prisma.order.findFirst({where:{id,customerId},select:{id:true}});
 if(!order)return NextResponse.json({error:"Поръчката не е намерена."},{status:404});
 const body=await request.json().catch(()=>null) as {note?:unknown}|null;
 const note=typeof body?.note==="string"?body.note.trim():"";
 if(note.length<3||note.length>2000)return NextResponse.json({error:"Бележката трябва да е между 3 и 2000 символа."},{status:400});
 const saved=await prisma.orderPrivateNote.create({data:{orderId:id,customerId,body:note}});
 return NextResponse.json({success:true,note:{id:saved.id,createdAt:saved.createdAt}},{status:201,headers:{"Cache-Control":"no-store"}});
}