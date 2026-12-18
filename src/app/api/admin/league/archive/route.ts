import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { archiveLeague, deleteArchivedLeague } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { error: 'Solo el Comisionado (admin) puede cerrar y archivar temporadas' },
        { status: 403 }
      );
    }

    let leagueId: string | undefined;
    try {
      const body = await req.json();
      leagueId = body?.leagueId;
    } catch {
      // Optional body
    }

    const archived = await archiveLeague(leagueId);
    if (!archived) {
      return NextResponse.json(
        { error: 'No se encontró ninguna temporada activa para cerrar' },
        { status: 404 }
      );
    }

    const championName = archived.finalStandings?.[0]?.playerName;

    return NextResponse.json({
      success: true,
      league: archived,
      message: championName
        ? `Temporada "${archived.seasonName}" cerrada y archivada en el historial. Campeón: ${championName}.`
        : `Temporada "${archived.seasonName}" cerrada y archivada en el historial.`,
    });
  } catch (error: any) {
    console.error('Error archiving league:', error);
    return NextResponse.json(
      { error: error.message || 'Error al cerrar y archivar la temporada' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Acceso no autorizado' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const leagueId = searchParams.get('leagueId');

    if (!leagueId) {
      return NextResponse.json({ error: 'Falta el ID de la temporada archivada' }, { status: 400 });
    }

    const deleted = await deleteArchivedLeague(leagueId);
    if (!deleted) {
      return NextResponse.json(
        { error: 'No se encontró esa temporada archivada' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Temporada eliminada del historial correctamente.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Error al eliminar la temporada archivada' },
      { status: 500 }
    );
  }
}
