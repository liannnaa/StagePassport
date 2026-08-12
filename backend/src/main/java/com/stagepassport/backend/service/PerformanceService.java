package com.stagepassport.backend.service;

import com.stagepassport.backend.dto.catalog.CatalogResponse;
import com.stagepassport.backend.dto.catalog.CatalogSyncRowRequest;
import com.stagepassport.backend.dto.performance.ArtistGenreSyncRequest;
import com.stagepassport.backend.dto.performance.ArtistGenreSyncResponse;
import com.stagepassport.backend.dto.performance.FullPerformanceBatchRequest;
import com.stagepassport.backend.dto.performance.FullPerformanceBatchResponse;
import com.stagepassport.backend.dto.performance.PerformanceRequest;
import com.stagepassport.backend.dto.performance.PerformanceResponse;
import com.stagepassport.backend.dto.performance.PerformanceUpdateRequest;
import com.stagepassport.backend.repository.CatalogRepository;
import com.stagepassport.backend.repository.PerformanceRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class PerformanceService {

    private final PerformanceRepository performanceRepository;
    private final CatalogRepository catalogRepository;
    private final SqlPerformanceService sqlPerformanceService;
    private final SqlCatalogService sqlCatalogService;

    public PerformanceService(
            PerformanceRepository performanceRepository,
            CatalogRepository catalogRepository,
            SqlPerformanceService sqlPerformanceService,
            SqlCatalogService sqlCatalogService
    ) {
        this.performanceRepository = performanceRepository;
        this.catalogRepository = catalogRepository;
        this.sqlPerformanceService = sqlPerformanceService;
        this.sqlCatalogService = sqlCatalogService;
    }

    public List<PerformanceResponse> getPerformancesForUser(String uid) throws Exception {
        return performanceRepository.findByUserId(uid);
    }

    public PerformanceResponse createPerformanceForUser(
        String uid,
        PerformanceRequest request
	) throws Exception {
		PerformanceResponse created = performanceRepository.insert(uid, request);

		try {
				sqlPerformanceService.createFromPerformance(uid, created);
		} catch (Exception e) {
				System.err.println("Postgres dual-write failed for performance " + created.id());
				e.printStackTrace();
		}

		return created;
	}

    public List<PerformanceResponse> createPerformancesForUser(
        String uid,
        List<PerformanceRequest> requests
	) throws Exception {
		List<PerformanceResponse> created =
				performanceRepository.insertMany(uid, requests);
		try {
			sqlPerformanceService.createManyFromPerformances(uid, created);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for batch performance create");
			e.printStackTrace();
		}

		return created;
	}

    public void updatePerformanceForUser(
			String uid,
			String performanceId,
			PerformanceRequest request
	) throws Exception {
		performanceRepository.update(uid, performanceId, request);

		try {
			sqlPerformanceService.updatePerformance(uid, performanceId, request);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for performance update " + performanceId);
			e.printStackTrace();
		}
	}

	public void deletePerformanceForUser(
			String uid,
			String performanceId
	) throws Exception {
		performanceRepository.delete(uid, performanceId);

		try {
			sqlPerformanceService.deletePerformance(uid, performanceId);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for performance delete " + performanceId);
			e.printStackTrace();
		}
	}

	public List<PerformanceResponse> updatePerformancesForUser(
			String uid,
			List<PerformanceUpdateRequest> updates
	) throws Exception {
		List<PerformanceResponse> updated = performanceRepository.updateMany(uid, updates);

		try {
			sqlPerformanceService.updateManyPerformances(uid, updates);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for batch performance update");
			e.printStackTrace();
		}

		return updated;
	}

	public void deletePerformancesForUser(
			String uid,
			List<String> performanceIds
	) throws Exception {
		performanceRepository.deleteMany(uid, performanceIds);

		try {
			sqlPerformanceService.deleteManyPerformances(uid, performanceIds);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for batch performance delete");
			e.printStackTrace();
		}
	}

    public ArtistGenreSyncResponse syncGenresByArtist(
            String uid,
            ArtistGenreSyncRequest request
    ) throws Exception {
        String genre = request.genre() == null ? "" : request.genre().trim();
        String subGenre = request.subGenre() == null ? "" : request.subGenre().trim();

        List<PerformanceResponse> updatedPerformances =
                performanceRepository.updateGenresByArtist(
                        uid,
                        request.artistName(),
                        genre,
                        subGenre
                );

        CatalogResponse catalog = catalogRepository.syncCatalog(
                uid,
                List.of(new CatalogSyncRowRequest(
                        "",
                        "",
                        genre,
                        subGenre,
                        "",
                        List.of()
                ))
        );

        try {
            sqlPerformanceService.updateGenresByArtist(
                    uid,
                    request.artistName(),
                    genre,
                    subGenre
            );
            sqlCatalogService.syncCatalog(
                    uid,
                    List.of(new CatalogSyncRowRequest(
                            "",
                            "",
                            genre,
                            subGenre,
                            "",
                            List.of()
                    ))
            );
        } catch (Exception e) {
            System.err.println("Postgres dual-write failed for artist genre sync " + request.artistName());
            e.printStackTrace();
        }

        return new ArtistGenreSyncResponse(updatedPerformances, catalog);
    }

    public FullPerformanceBatchResponse createBatchFull(
			String uid,
			FullPerformanceBatchRequest request
	) throws Exception {
		List<PerformanceResponse> created =
				performanceRepository.insertMany(uid, request.performances());

		try {
			sqlPerformanceService.createManyFromPerformances(uid, created);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for full batch performance create");
			e.printStackTrace();
		}

		List<PerformanceResponse> updated = new ArrayList<>();

		if (request.syncArtistGenres()) {
			for (PerformanceRequest performance : request.performances()) {
				updated.addAll(
						performanceRepository.updateGenresByArtist(
								uid,
								performance.artist(),
								performance.genre(),
								performance.subGenre()
						)
				);

				try {
					sqlPerformanceService.updateGenresByArtist(
							uid,
							performance.artist(),
							performance.genre(),
							performance.subGenre()
					);
				} catch (Exception e) {
					System.err.println("Postgres dual-write failed for full batch artist genre sync " + performance.artist());
					e.printStackTrace();
				}
			}
		}

		List<CatalogSyncRowRequest> catalogRows = request.performances()
				.stream()
				.map(row -> new CatalogSyncRowRequest(
						row.venue(),
						row.city(),
						row.genre(),
						row.subGenre(),
						row.billing(),
						row.tags()
				))
				.toList();

		CatalogResponse catalog =
				catalogRepository.syncCatalog(uid, catalogRows);

		try {
			sqlCatalogService.syncCatalog(uid, catalogRows);
		} catch (Exception e) {
			System.err.println("Postgres dual-write failed for full batch catalog sync");
			e.printStackTrace();
		}

		return new FullPerformanceBatchResponse(
				created,
				updated,
				catalog
		);
	}
}
